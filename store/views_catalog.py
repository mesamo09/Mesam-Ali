import csv
import io
import json
import random
import re
from decimal import Decimal, InvalidOperation

from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Count, Q
from django.http import HttpResponse, JsonResponse
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods
from openpyxl import Workbook, load_workbook

from .auth_utils import get_or_create_customer_profile, get_user_from_request, get_user_seller_profile
from .models import Category, Product, ProductVariation, SellerProfile, VehicleCompatibility
from .seed_data import ensure_seeded
from .serializers import serialize_category, serialize_product

EXPORT_COLUMNS = [
    'id',
    'sku',
    'name',
    'brand',
    'category',
    'subcategory',
    'price',
    'original_price',
    'stock',
    'image',
    'images',
    'description',
    'features',
    'specifications',
    'vehicle_compatibility',
    'variations',
    'is_featured',
]

VEHICLE_STR_RE = re.compile(
    r'^(?P<name>.+?)(?:\s*\((?P<y1>\d{4})(?:\s*[-–]\s*(?P<y2>\d{4}))?\))?$'
)
KNOWN_MULTI_WORD_MAKES = {'Land Rover', 'Mercedes Benz', 'Mercedes-Benz', 'MG Motors'}


def _is_admin(user) -> bool:
    if not user:
        return False
    if user.is_staff or user.is_superuser:
        return True
    profile = get_or_create_customer_profile(user)
    return profile.role == 'admin'


def _require_catalog_manager(request):
    user = get_user_from_request(request)
    if not user:
        return None, False, None, JsonResponse({'error': 'Authentication required.'}, status=401)
    is_admin = _is_admin(user)
    if is_admin:
        return user, True, None, None
    seller_profile = get_user_seller_profile(user)
    if not seller_profile:
        return None, False, None, JsonResponse(
            {'error': 'Administrator or approved seller authorization required.'},
            status=403,
        )
    if seller_profile.status != 'approved':
        return None, False, None, JsonResponse(
            {'error': 'Your seller store must be approved before managing catalogue items.'},
            status=403,
        )
    return user, False, seller_profile, None


def _parse_int_optional(val, default=None):
    if val is None or str(val).strip() == '':
        return default
    return int(str(val).strip())


def parse_vehicle_entries(raw_compat) -> tuple[list[dict], list[str], list[str]]:
    """
    Parses structured dicts or string labels like:
      'Toyota Corolla (2014-2024); Honda Civic (2016-2022); Universal'
    Returns (structured_rows, display_labels, validation_errors).
    """
    structured: list[dict] = []
    labels: list[str] = []
    errors: list[str] = []

    if raw_compat is None or raw_compat == '':
        return structured, labels, errors

    entries = raw_compat
    if isinstance(raw_compat, str):
        text = raw_compat.strip()
        if text.startswith('['):
            try:
                entries = json.loads(text)
            except ValueError:
                return [], [], ['Invalid JSON format in vehicle_compatibility.']
        else:
            entries = [part.strip() for part in re.split(r'[;\n]+', text) if part.strip()]

    if not isinstance(entries, list):
        return [], [], ['Vehicle compatibility must be a list or semicolon-separated string.']

    for idx, item in enumerate(entries, start=1):
        if isinstance(item, dict):
            is_universal = bool(item.get('isUniversal', False))
            make = str(item.get('make') or '').strip()
            model = str(item.get('model') or '').strip()
            notes = str(item.get('notes') or '').strip()
            try:
                y1 = _parse_int_optional(item.get('yearFrom'))
                y2 = _parse_int_optional(item.get('yearTo'))
            except ValueError:
                errors.append(f'Fitment #{idx}: Year must be numeric (e.g. 2018).')
                continue
        else:
            raw_str = str(item).strip()
            if not raw_str:
                continue
            low = raw_str.lower()
            if low in {'universal', 'all vehicles', 'all'}:
                structured.append({
                    'make': '',
                    'model': '',
                    'yearFrom': None,
                    'yearTo': None,
                    'isUniversal': True,
                    'notes': '',
                })
                labels.append('Universal')
                continue

            m = VEHICLE_STR_RE.match(raw_str)
            if not m:
                errors.append(f'Fitment #{idx}: Could not parse "{raw_str}".')
                continue
            name_part = m.group('name').strip()
            y1 = int(m.group('y1')) if m.group('y1') else None
            y2 = int(m.group('y2')) if m.group('y2') else y1
            is_universal = False
            notes = ''

            matched_make = ''
            for mw in KNOWN_MULTI_WORD_MAKES:
                if name_part.lower().startswith(mw.lower() + ' '):
                    matched_make = mw
                    model = name_part[len(mw):].strip()
                    break
            if matched_make:
                make = matched_make
            else:
                parts = name_part.split(' ', 1)
                make = parts[0] if len(parts) == 2 else ''
                model = parts[1] if len(parts) == 2 else parts[0]

        if not is_universal:
            if not model and not make:
                errors.append(f'Fitment #{idx}: Vehicle make or model is required.')
                continue
            for y_val in (y1, y2):
                if y_val is not None and (y_val < 1950 or y_val > 2035):
                    errors.append(f'Fitment #{idx}: Year {y_val} must be between 1950 and 2035.')
                    break
            else:
                if y1 is not None and y2 is not None and y1 > y2:
                    errors.append(f'Fitment #{idx}: Year From ({y1}) cannot exceed Year To ({y2}).')
                    continue
                structured.append({
                    'make': make,
                    'model': model,
                    'yearFrom': y1,
                    'yearTo': y2,
                    'isUniversal': False,
                    'notes': notes,
                })
                base_lbl = f'{make} {model}'.strip()
                if y1 and y2 and y1 != y2:
                    labels.append(f'{base_lbl} ({y1}-{y2})')
                elif y1:
                    labels.append(f'{base_lbl} ({y1})')
                else:
                    labels.append(base_lbl)
        else:
            structured.append({
                'make': '',
                'model': '',
                'yearFrom': None,
                'yearTo': None,
                'isUniversal': True,
                'notes': notes,
            })
            if 'Universal' not in labels:
                labels.append('Universal')

    return structured, labels, errors


def parse_variations_payload(raw_variations, base_price: Decimal | None = None) -> tuple[list[dict], list[str]]:
    """
    Accepts list of variation dicts OR JSON string OR semicolon format:
      'SKU-BLK|Charcoal Black|54.99|12|Color=Black,Size=Sedan'
    """
    if raw_variations is None or raw_variations == '':
        return [], []

    items = raw_variations
    if isinstance(raw_variations, str):
        text = raw_variations.strip()
        if not text:
            return [], []
        if text.startswith('['):
            try:
                items = json.loads(text)
            except ValueError:
                return [], ['Invalid JSON format in variations column.']
        else:
            parsed_items = []
            for segment in text.split(';'):
                seg = segment.strip()
                if not seg:
                    continue
                parts = [p.strip() for p in seg.split('|')]
                if len(parts) < 2:
                    return [], [f'Variation "{seg}" must use format SKU|Name|Price|Stock.']
                attrs = {}
                if len(parts) >= 5 and parts[4]:
                    for kv in parts[4].split(','):
                        if '=' in kv:
                            k, v = kv.split('=', 1)
                            attrs[k.strip()] = v.strip()
                parsed_items.append({
                    'sku': parts[0],
                    'name': parts[1],
                    'price': parts[2] if len(parts) >= 3 and parts[2] else (str(base_price) if base_price else ''),
                    'stock': parts[3] if len(parts) >= 4 and parts[3] else '0',
                    'attributes': attrs,
                })
            items = parsed_items

    if not isinstance(items, list):
        return [], ['Variations must be a list or formatted string.']

    cleaned: list[dict] = []
    errors: list[str] = []
    seen_skus: set[str] = set()

    for idx, entry in enumerate(items, start=1):
        if not isinstance(entry, dict):
            errors.append(f'Variation #{idx}: Invalid format.')
            continue
        v_sku = str(entry.get('sku') or '').strip()
        v_name = str(entry.get('name') or '').strip()
        if not v_sku:
            errors.append(f'Variation #{idx}: SKU is required.')
            continue
        if v_sku.lower() in seen_skus:
            errors.append(f'Variation #{idx}: Duplicate variation SKU "{v_sku}".')
            continue
        seen_skus.add(v_sku.lower())
        if not v_name:
            errors.append(f'Variation #{idx}: Name is required.')
            continue

        try:
            v_price = Decimal(str(entry.get('price') if entry.get('price') not in (None, '') else (base_price or 0)))
            if v_price <= 0:
                errors.append(f'Variation "{v_sku}": Price must be greater than zero.')
                continue
        except (InvalidOperation, ValueError, TypeError):
            errors.append(f'Variation "{v_sku}": Invalid price.')
            continue

        v_orig = entry.get('originalPrice')
        v_orig_dec = None
        if v_orig not in (None, ''):
            try:
                v_orig_dec = Decimal(str(v_orig))
                if v_orig_dec < 0:
                    errors.append(f'Variation "{v_sku}": Original price cannot be negative.')
                    continue
            except (InvalidOperation, ValueError, TypeError):
                errors.append(f'Variation "{v_sku}": Invalid original price.')
                continue

        try:
            v_stock = int(entry.get('stock') if entry.get('stock') not in (None, '') else 0)
            if v_stock < 0:
                errors.append(f'Variation "{v_sku}": Stock cannot be negative.')
                continue
        except (ValueError, TypeError):
            errors.append(f'Variation "{v_sku}": Stock must be a non-negative integer.')
            continue

        attrs = entry.get('attributes') if isinstance(entry.get('attributes'), dict) else {}
        cleaned.append({
            'id': str(entry.get('id') or '').strip(),
            'sku': v_sku,
            'name': v_name,
            'attributes': {str(k): str(v) for k, v in attrs.items()},
            'price': v_price,
            'originalPrice': v_orig_dec,
            'stock': v_stock,
            'image': str(entry.get('image') or '').strip(),
            'isActive': bool(entry.get('isActive', True)),
        })

    return cleaned, errors


def apply_compatibilities_and_variations(
    product: Product,
    compat_rows: list[dict] | None = None,
    compat_labels: list[str] | None = None,
    variation_rows: list[dict] | None = None,
    sync_stock_from_variations: bool = True,
):
    if compat_rows is not None:
        product.vehicle_compatibilities.all().delete()
        for row in compat_rows:
            VehicleCompatibility.objects.create(
                product=product,
                make=row['make'],
                model=row['model'],
                year_from=row['yearFrom'],
                year_to=row['yearTo'],
                is_universal=row['isUniversal'],
                notes=row['notes'],
            )
        if compat_labels is not None:
            product.compatible_vehicles = compat_labels
            product.save(update_fields=['compatible_vehicles'])

    if variation_rows is not None:
        kept_ids: set[str] = set()
        for idx, row in enumerate(variation_rows, start=1):
            var_id = row['id'] or f'{product.id}-var-{idx}-{slugify(row["sku"])[:24]}'
            existing_by_sku = ProductVariation.objects.filter(sku__iexact=row['sku'], product=product).first()
            if existing_by_sku:
                var_id = existing_by_sku.id
            elif ProductVariation.objects.filter(id=var_id).exclude(product=product).exists():
                var_id = f'{product.id}-{random.randint(100, 9999)}'

            ProductVariation.objects.update_or_create(
                id=var_id,
                defaults={
                    'product': product,
                    'sku': row['sku'],
                    'name': row['name'],
                    'attributes': row['attributes'],
                    'price': row['price'],
                    'original_price': row['originalPrice'],
                    'stock': row['stock'],
                    'image': row['image'],
                    'is_active': row['isActive'],
                },
            )
            kept_ids.add(var_id)

        product.variations.exclude(id__in=kept_ids).delete()
        active_vars = list(product.variations.filter(is_active=True))
        product.has_variations = len(active_vars) > 0
        if active_vars and sync_stock_from_variations:
            product.stock = sum(max(0, v.stock) for v in active_vars)
            product.price = min(v.price for v in active_vars)
        product.save(update_fields=['has_variations', 'stock', 'price'])


def build_category_counts_map(approved_only: bool = True) -> dict[str, int]:
    base_qs = Product.objects.all()
    if approved_only:
        base_qs = base_qs.filter(is_approved=True)
    counts: dict[str, int] = {}
    for row in base_qs.values('category_id').annotate(c=Count('id')):
        if row['category_id']:
            counts[row['category_id']] = counts.get(row['category_id'], 0) + row['c']
    for row in base_qs.values('subcategory_id').annotate(c=Count('id')):
        if row['subcategory_id']:
            counts[row['subcategory_id']] = counts.get(row['subcategory_id'], 0) + row['c']
    return counts


@require_GET
def categories_list_view(request):
    ensure_seeded()
    counts_map = build_category_counts_map(approved_only=True)
    roots = Category.objects.filter(parent__isnull=True, is_active=True).prefetch_related('subcategories')
    all_cats = Category.objects.filter(is_active=True).select_related('parent')
    return JsonResponse({
        'categories': [serialize_category(c, include_subcategories=True, counts_map=counts_map) for c in roots],
        'allCategories': [serialize_category(c, include_subcategories=False, counts_map=counts_map) for c in all_cats],
    })


@require_GET
def products_list_view(request):
    ensure_seeded()
    user = get_user_from_request(request)
    is_admin = _is_admin(user) if user else False
    seller_profile = get_user_seller_profile(user) if user else None

    qs = (
        Product.objects.select_related('category', 'category__parent', 'subcategory', 'seller')
        .prefetch_related('variations', 'vehicle_compatibilities')
        .all()
    )

    include_unapproved = (request.GET.get('includeUnapproved') or '').lower() == 'true'
    if include_unapproved and is_admin:
        pass
    elif include_unapproved and seller_profile:
        qs = qs.filter(Q(is_approved=True) | Q(seller=seller_profile))
    else:
        qs = qs.filter(is_approved=True)

    q = (request.GET.get('q') or '').strip()
    if q:
        qs = qs.filter(
            Q(name__icontains=q)
            | Q(sku__icontains=q)
            | Q(brand__icontains=q)
            | Q(description__icontains=q)
            | Q(seller_name__icontains=q)
            | Q(category__name__icontains=q)
            | Q(subcategory__name__icontains=q)
            | Q(variations__sku__icontains=q)
            | Q(variations__name__icontains=q)
            | Q(vehicle_compatibilities__make__icontains=q)
            | Q(vehicle_compatibilities__model__icontains=q)
            | Q(compatible_vehicles__icontains=q)
        )

    cat = (request.GET.get('category') or '').strip()
    if cat and cat != 'all':
        qs = qs.filter(
            Q(category_id=cat)
            | Q(category__parent_id=cat)
            | Q(subcategory_id=cat)
            | Q(subcategory__parent_id=cat)
        )

    subcat = (request.GET.get('subcategory') or '').strip()
    if subcat and subcat != 'all':
        qs = qs.filter(Q(subcategory_id=subcat) | Q(category_id=subcat))

    brand = (request.GET.get('brand') or '').strip()
    if brand and brand != 'all':
        qs = qs.filter(brand__iexact=brand)

    seller_id = (request.GET.get('sellerId') or '').strip()
    if seller_id and seller_id != 'all':
        qs = qs.filter(seller_id=seller_id)

    if (request.GET.get('featured') or '').lower() == 'true':
        qs = qs.filter(is_featured=True)

    if (request.GET.get('inStock') or '').lower() == 'true':
        qs = qs.filter(Q(stock__gt=0) | Q(variations__stock__gt=0, variations__is_active=True))

    min_price = (request.GET.get('minPrice') or '').strip()
    if min_price:
        try:
            qs = qs.filter(price__gte=Decimal(min_price))
        except InvalidOperation:
            pass

    max_price = (request.GET.get('maxPrice') or '').strip()
    if max_price:
        try:
            qs = qs.filter(price__lte=Decimal(max_price))
        except InvalidOperation:
            pass

    make = (request.GET.get('make') or '').strip()
    model = (request.GET.get('model') or '').strip()
    year_str = (request.GET.get('year') or '').strip()
    year_val = None
    if year_str:
        try:
            year_val = int(year_str)
        except ValueError:
            year_val = None

    if make or model or year_val is not None:
        structured_match = Q(vehicle_compatibilities__is_universal=True)
        specific_vc = Q(vehicle_compatibilities__is_universal=False)
        if make:
            specific_vc &= Q(vehicle_compatibilities__make__iexact=make) | Q(vehicle_compatibilities__make='')
        if model:
            specific_vc &= Q(vehicle_compatibilities__model__icontains=model)
        if year_val is not None:
            specific_vc &= (
                (Q(vehicle_compatibilities__year_from__isnull=True) | Q(vehicle_compatibilities__year_from__lte=year_val))
                & (Q(vehicle_compatibilities__year_to__isnull=True) | Q(vehicle_compatibilities__year_to__gte=year_val))
            )
        structured_match |= specific_vc

        # Legacy fallback for products whose compatibility lives in JSON list only
        legacy_match = Q(vehicle_compatibilities__isnull=True) & (
            Q(compatible_vehicles__icontains='Universal') | Q(compatible_vehicles__icontains='All Vehicles')
        )
        if model:
            legacy_match |= Q(vehicle_compatibilities__isnull=True) & Q(compatible_vehicles__icontains=model)
        elif make:
            legacy_match |= Q(vehicle_compatibilities__isnull=True) & Q(compatible_vehicles__icontains=make)

        qs = qs.filter(structured_match | legacy_match)

    sort = (request.GET.get('sort') or 'featured').strip()
    order_map = {
        'featured': ('-is_featured', 'id'),
        'price-asc': ('price', 'id'),
        'price-desc': ('-price', 'id'),
        'rating': ('-rating', '-review_count', 'id'),
        'newest': ('-created_at', 'id'),
        'name-asc': ('name', 'id'),
    }
    qs = qs.distinct().order_by(*order_map.get(sort, ('-is_featured', 'id')))

    try:
        page = max(1, int(request.GET.get('page') or 1))
    except ValueError:
        page = 1
    try:
        page_size = min(100, max(1, int(request.GET.get('pageSize') or 12)))
    except ValueError:
        page_size = 12

    paginator = Paginator(qs, page_size)
    page_obj = paginator.get_page(page)

    brands = sorted(
        b for b in Product.objects.filter(is_approved=True).exclude(brand='').values_list('brand', flat=True).distinct()
    )

    return JsonResponse({
        'items': [serialize_product(p) for p in page_obj.object_list],
        'totalCount': paginator.count,
        'page': page_obj.number,
        'pageSize': page_size,
        'totalPages': paginator.num_pages,
        'hasNext': page_obj.has_next(),
        'hasPrevious': page_obj.has_previous(),
        'facets': {
            'brands': brands,
            'categoryCounts': build_category_counts_map(approved_only=not (include_unapproved and is_admin)),
        },
    })


def _format_compat_export(p: Product) -> str:
    vcs = list(p.vehicle_compatibilities.all())
    if vcs:
        parts = []
        for vc in vcs:
            if vc.is_universal:
                parts.append('Universal')
            else:
                lbl = f'{vc.make} {vc.model}'.strip()
                if vc.year_from and vc.year_to and vc.year_from != vc.year_to:
                    lbl += f' ({vc.year_from}-{vc.year_to})'
                elif vc.year_from:
                    lbl += f' ({vc.year_from})'
                parts.append(lbl)
        return '; '.join(parts)
    return '; '.join(str(x) for x in (p.compatible_vehicles or []))


def _product_to_export_row(p: Product) -> list:
    variations_data = [
        {
            'sku': v.sku,
            'name': v.name,
            'price': str(v.price),
            'originalPrice': str(v.original_price) if v.original_price is not None else None,
            'stock': v.stock,
            'attributes': v.attributes or {},
        }
        for v in p.variations.all()
        if v.is_active
    ]
    return [
        p.id,
        p.sku or '',
        p.name,
        p.brand or '',
        p.category_id,
        p.subcategory_id or '',
        str(p.price),
        str(p.original_price) if p.original_price is not None else '',
        p.stock,
        p.image or '',
        ' | '.join(str(img) for img in (p.images or []) if img),
        p.description or '',
        ' | '.join(str(f) for f in (p.features or []) if f),
        json.dumps(p.specifications or {}),
        _format_compat_export(p),
        json.dumps(variations_data) if variations_data else '',
        'true' if p.is_featured else 'false',
    ]


@require_GET
def catalog_export_view(request):
    ensure_seeded()
    _, is_admin, seller_profile, err = _require_catalog_manager(request)
    if err:
        return err

    fmt = (request.GET.get('format') or 'csv').strip().lower()
    if fmt not in {'csv', 'xlsx'}:
        return JsonResponse({'error': 'Supported export formats are csv and xlsx.'}, status=400)

    is_template = (request.GET.get('template') or '').lower() == 'true'

    rows: list[list] = []
    if not is_template:
        qs = (
            Product.objects.select_related('category', 'subcategory', 'seller')
            .prefetch_related('variations', 'vehicle_compatibilities')
            .all()
            .order_by('id')
        )
        if not is_admin:
            qs = qs.filter(seller=seller_profile)
        elif request.GET.get('sellerId'):
            qs = qs.filter(seller_id=request.GET.get('sellerId'))

        rows = [_product_to_export_row(p) for p in qs]

    filename = f'mesam-catalog-{"template" if is_template else "export"}.{fmt}'

    if fmt == 'csv':
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(EXPORT_COLUMNS)
        writer.writerows(rows)
        resp = HttpResponse(buf.getvalue(), content_type='text/csv; charset=utf-8')
        resp['Content-Disposition'] = f'attachment; filename="{filename}"'
        return resp

    wb = Workbook()
    ws = wb.active
    ws.title = 'Products'
    ws.append(EXPORT_COLUMNS)
    for row in rows:
        ws.append(row)

    guide = wb.create_sheet('Format Guide')
    guide.append(['Column', 'Required', 'Format / Notes'])
    guide.append(['id', 'No', 'Leave blank for new products; include existing ID to update.'])
    guide.append(['sku', 'Recommended', 'Unique product SKU (required to stay unique across catalog).'])
    guide.append(['name', 'Yes', 'Product title (max 200 chars).'])
    guide.append(['brand', 'No', 'Manufacturer or accessory brand name.'])
    guide.append(['category', 'Yes', 'Existing category ID/slug or exact name (e.g. interior, lighting).'])
    guide.append(['subcategory', 'No', 'Existing subcategory ID/slug or exact name under category.'])
    guide.append(['price', 'Yes', 'Positive decimal retail price (e.g. 49.99).'])
    guide.append(['original_price', 'No', 'Optional compare-at price (>= 0).'])
    guide.append(['stock', 'Yes', 'Non-negative integer stock quantity.'])
    guide.append(['image', 'No', 'Primary image URL or built-in asset name.'])
    guide.append(['images', 'No', 'Gallery image URLs separated by " | ".'])
    guide.append(['description', 'No', 'Product description text.'])
    guide.append(['features', 'No', 'Feature bullets separated by " | ".'])
    guide.append(['specifications', 'No', 'JSON object e.g. {"Material":"ABS","Warranty":"1 Year"}.'])
    guide.append(['vehicle_compatibility', 'No', 'Semicolon-separated e.g. Toyota Corolla (2014-2024); Honda Civic (2016-2022) or Universal.'])
    guide.append(['variations', 'No', 'JSON array or SKU|Name|Price|Stock|Attr=Val; ...'])
    guide.append(['is_featured', 'No', 'true or false (admin only).'])

    out = io.BytesIO()
    wb.save(out)
    out.seek(0)
    resp = HttpResponse(
        out.getvalue(),
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    resp['Content-Disposition'] = f'attachment; filename="{filename}"'
    return resp


def _read_import_rows(request) -> tuple[list[dict], bool, str, str | None]:
    """Extracts tabular rows from multipart CSV/XLSX upload OR JSON body."""
    content_type = (request.content_type or '').lower()

    if 'multipart/form-data' in content_type and request.FILES.get('file'):
        uploaded = request.FILES['file']
        fname = (uploaded.name or '').lower()
        validate_only = (request.POST.get('validateOnly') or '').lower() == 'true'
        mode = (request.POST.get('mode') or 'upsert').strip().lower()
        raw_bytes = uploaded.read()

        if fname.endswith('.xlsx'):
            try:
                wb = load_workbook(io.BytesIO(raw_bytes), read_only=True, data_only=True)
                ws = wb.active
                rows_iter = ws.iter_rows(values_only=True)
                headers_raw = next(rows_iter, None)
                if not headers_raw:
                    return [], validate_only, mode, 'Excel worksheet is empty.'
                headers = [str(h or '').strip().lower() for h in headers_raw]
                parsed = []
                for row_vals in rows_iter:
                    if not any(v is not None and str(v).strip() != '' for v in row_vals):
                        continue
                    row_dict = {
                        headers[i]: ('' if i >= len(row_vals) or row_vals[i] is None else str(row_vals[i]).strip())
                        for i in range(len(headers))
                        if headers[i]
                    }
                    parsed.append(row_dict)
                return parsed, validate_only, mode, None
            except Exception as exc:
                return [], validate_only, mode, f'Unable to read Excel (.xlsx) file: {exc}'

        if fname.endswith('.csv') or fname == '':
            try:
                text = raw_bytes.decode('utf-8-sig')
                reader = csv.DictReader(io.StringIO(text))
                if not reader.fieldnames:
                    return [], validate_only, mode, 'CSV file has no header row.'
                parsed = [
                    {str(k or '').strip().lower(): (str(v).strip() if v is not None else '') for k, v in r.items() if k}
                    for r in reader
                    if any(v is not None and str(v).strip() != '' for v in r.values())
                ]
                return parsed, validate_only, mode, None
            except UnicodeDecodeError:
                return [], validate_only, mode, 'CSV file must be UTF-8 encoded.'
        return [], validate_only, mode, 'Unsupported file type. Upload a .csv or .xlsx file.'

    try:
        body = json.loads(request.body.decode('utf-8')) if request.body else {}
    except (ValueError, UnicodeDecodeError):
        return [], False, 'upsert', 'Invalid JSON request body.'

    validate_only = bool(body.get('validateOnly', False))
    mode = str(body.get('mode') or 'upsert').strip().lower()

    if isinstance(body.get('rows'), list):
        norm = [
            {str(k).strip().lower(): ('' if v is None else v) for k, v in row.items()}
            for row in body['rows']
            if isinstance(row, dict)
        ]
        return norm, validate_only, mode, None

    if isinstance(body.get('csvText'), str):
        reader = csv.DictReader(io.StringIO(body['csvText']))
        if not reader.fieldnames:
            return [], validate_only, mode, 'CSV text has no header row.'
        parsed = [
            {str(k or '').strip().lower(): (str(v).strip() if v is not None else '') for k, v in r.items() if k}
            for r in reader
            if any(v is not None and str(v).strip() != '' for v in r.values())
        ]
        return parsed, validate_only, mode, None

    return [], validate_only, mode, 'No CSV/Excel file or rows payload supplied.'


@csrf_exempt
@require_http_methods(['POST'])
def catalog_import_view(request):
    ensure_seeded()
    _, is_admin, seller_profile, err = _require_catalog_manager(request)
    if err:
        return err

    raw_rows, validate_only, mode, parse_err = _read_import_rows(request)
    if parse_err:
        return JsonResponse({'success': False, 'valid': False, 'errors': [{'row': 0, 'field': 'file', 'message': parse_err}]}, status=400)

    if not raw_rows:
        return JsonResponse({
            'success': False,
            'valid': False,
            'errors': [{'row': 0, 'field': 'file', 'message': 'Uploaded file contains zero product data rows.'}],
        }, status=400)

    if len(raw_rows) > 2000:
        return JsonResponse({
            'success': False,
            'valid': False,
            'errors': [{'row': 0, 'field': 'file', 'message': 'Maximum 2,000 rows per batch import.'}],
        }, status=400)

    all_cats = list(Category.objects.select_related('parent').all())
    cat_by_id = {c.id.lower(): c for c in all_cats}
    cat_by_name = {c.name.lower(): c for c in all_cats}
    sellers_by_id = {s.id: s for s in SellerProfile.objects.all()}

    errors: list[dict] = []
    prepared: list[dict] = []
    seen_file_skus: dict[str, int] = {}
    seen_file_ids: dict[str, int] = {}
    seen_var_skus: dict[str, int] = {}

    for row_idx, row in enumerate(raw_rows, start=2):
        row_id = str(row.get('id') or '').strip()
        sku = str(row.get('sku') or '').strip()
        name = str(row.get('name') or '').strip()
        brand = str(row.get('brand') or '').strip()

        if not name:
            errors.append({'row': row_idx, 'field': 'name', 'message': 'Product name is required.'})
            continue
        if len(name) > 200:
            errors.append({'row': row_idx, 'field': 'name', 'message': 'Product name cannot exceed 200 characters.'})
            continue

        existing = None
        if row_id:
            if row_id in seen_file_ids:
                errors.append({'row': row_idx, 'field': 'id', 'message': f'Duplicate ID "{row_id}" also appears on row {seen_file_ids[row_id]}.'})
                continue
            seen_file_ids[row_id] = row_idx
            existing = Product.objects.filter(id=row_id).first()

        if sku:
            sku_low = sku.lower()
            if sku_low in seen_file_skus:
                errors.append({'row': row_idx, 'field': 'sku', 'message': f'Duplicate SKU "{sku}" also appears on row {seen_file_skus[sku_low]}.'})
                continue
            seen_file_skus[sku_low] = row_idx

            sku_match = Product.objects.filter(sku__iexact=sku).first()
            if sku_match and existing and sku_match.id != existing.id:
                errors.append({'row': row_idx, 'field': 'sku', 'message': f'SKU "{sku}" is already assigned to another product ({sku_match.id}).'})
                continue
            if sku_match and not existing:
                existing = sku_match
            if ProductVariation.objects.filter(sku__iexact=sku).exists():
                errors.append({'row': row_idx, 'field': 'sku', 'message': f'SKU "{sku}" collides with an existing product variation SKU.'})
                continue

        if existing:
            if mode == 'create_only':
                errors.append({'row': row_idx, 'field': 'sku', 'message': f'Product "{existing.id}" already exists (create_only mode).'})
                continue
            if not is_admin and existing.seller_id != seller_profile.id:
                errors.append({'row': row_idx, 'field': 'id', 'message': f'Permission denied: product "{existing.id}" belongs to another seller.'})
                continue

        cat_raw = str(row.get('category') or '').strip().lower()
        cat_obj = cat_by_id.get(cat_raw) or cat_by_name.get(cat_raw)
        if not cat_obj:
            errors.append({'row': row_idx, 'field': 'category', 'message': f'Unknown category "{row.get("category") or ""}".'})
            continue

        subcat_obj = None
        sub_raw = str(row.get('subcategory') or '').strip().lower()
        if sub_raw:
            subcat_obj = cat_by_id.get(sub_raw) or cat_by_name.get(sub_raw)
            if not subcat_obj:
                errors.append({'row': row_idx, 'field': 'subcategory', 'message': f'Unknown subcategory "{row.get("subcategory")}".'})
                continue
            if subcat_obj.parent_id and subcat_obj.parent_id != cat_obj.id:
                errors.append({'row': row_idx, 'field': 'subcategory', 'message': f'Subcategory "{subcat_obj.name}" does not belong to category "{cat_obj.name}".'})
                continue
        elif cat_obj.parent_id:
            subcat_obj = cat_obj
            cat_obj = cat_obj.parent

        try:
            price_val = Decimal(str(row.get('price') or '').strip())
            if price_val <= 0:
                errors.append({'row': row_idx, 'field': 'price', 'message': 'Price must be greater than zero.'})
                continue
        except (InvalidOperation, ValueError):
            errors.append({'row': row_idx, 'field': 'price', 'message': f'Invalid decimal price "{row.get("price") or ""}".'})
            continue

        orig_raw = str(row.get('original_price') or row.get('originalprice') or '').strip()
        orig_val = None
        if orig_raw:
            try:
                orig_val = Decimal(orig_raw)
                if orig_val < 0:
                    errors.append({'row': row_idx, 'field': 'original_price', 'message': 'Original price cannot be negative.'})
                    continue
            except (InvalidOperation, ValueError):
                errors.append({'row': row_idx, 'field': 'original_price', 'message': f'Invalid original_price "{orig_raw}".'})
                continue

        try:
            stock_raw = str(row.get('stock') if row.get('stock') != '' else '0').strip()
            stock_val = int(float(stock_raw))
            if stock_val < 0:
                errors.append({'row': row_idx, 'field': 'stock', 'message': 'Stock cannot be negative.'})
                continue
        except (ValueError, TypeError):
            errors.append({'row': row_idx, 'field': 'stock', 'message': f'Invalid integer stock "{row.get("stock")}".'})
            continue

        specs_val = {}
        specs_raw = row.get('specifications')
        if isinstance(specs_raw, dict):
            specs_val = specs_raw
        elif isinstance(specs_raw, str) and specs_raw.strip():
            try:
                parsed_specs = json.loads(specs_raw)
                if not isinstance(parsed_specs, dict):
                    errors.append({'row': row_idx, 'field': 'specifications', 'message': 'Specifications must be a JSON object.'})
                    continue
                specs_val = parsed_specs
            except ValueError:
                errors.append({'row': row_idx, 'field': 'specifications', 'message': 'Specifications column contains invalid JSON.'})
                continue

        features_raw = row.get('features')
        if isinstance(features_raw, list):
            features_val = [str(f).strip() for f in features_raw if str(f).strip()]
        else:
            features_val = [p.strip() for p in re.split(r'[|\n]+', str(features_raw or '')) if p.strip()]

        images_raw = row.get('images')
        if isinstance(images_raw, list):
            images_val = [str(i).strip() for i in images_raw if str(i).strip()]
        else:
            images_val = [p.strip() for p in re.split(r'[|,\n]+', str(images_raw or '')) if p.strip()]

        compat_raw = row.get('vehicle_compatibility') or row.get('compatiblevehicles') or ''
        compat_struct, compat_labels, compat_errs = parse_vehicle_entries(compat_raw)
        if compat_errs:
            for msg in compat_errs:
                errors.append({'row': row_idx, 'field': 'vehicle_compatibility', 'message': msg})
            continue

        var_raw = row.get('variations')
        var_rows, var_errs = parse_variations_payload(var_raw, base_price=price_val)
        if var_errs:
            for msg in var_errs:
                errors.append({'row': row_idx, 'field': 'variations', 'message': msg})
            continue

        var_collision = False
        for vr in var_rows:
            v_low = vr['sku'].lower()
            if v_low in seen_var_skus or v_low in seen_file_skus:
                errors.append({'row': row_idx, 'field': 'variations', 'message': f'Variation SKU "{vr["sku"]}" is duplicated inside this file.'})
                var_collision = True
                break
            seen_var_skus[v_low] = row_idx
            existing_var = ProductVariation.objects.filter(sku__iexact=vr['sku']).first()
            if existing_var and (not existing or existing_var.product_id != existing.id):
                errors.append({'row': row_idx, 'field': 'variations', 'message': f'Variation SKU "{vr["sku"]}" already belongs to another product.'})
                var_collision = True
                break
        if var_collision:
            continue

        target_seller = seller_profile
        if is_admin:
            req_seller_id = str(row.get('sellerid') or row.get('seller_id') or '').strip()
            target_seller = (
                sellers_by_id.get(req_seller_id)
                or (existing.seller if existing else None)
                or sellers_by_id.get('seller-mesam-direct')
            )

        is_featured_raw = str(row.get('is_featured') or row.get('isfeatured') or '').strip().lower()
        is_featured_val = (is_featured_raw in {'true', '1', 'yes'}) if is_admin else (existing.is_featured if existing else False)

        has_var_column = str(row.get('variations') or '').strip()
        var_clear = has_var_column == '[]'
        prepared.append({
            'existing': existing,
            'rowId': row_id,
            'sku': sku or None,
            'name': name,
            'brand': brand,
            'category': cat_obj,
            'subcategory': subcat_obj,
            'price': price_val,
            'originalPrice': orig_val if orig_val is not None else price_val,
            'stock': stock_val,
            'image': str(row.get('image') or '').strip() or (existing.image if existing else 'hero_automotive_cockpit.jpg'),
            'images': images_val,
            'description': str(row.get('description') or '').strip() or (existing.description if existing else name),
            'features': features_val,
            'specifications': specs_val,
            'compatStruct': compat_struct,
            'compatLabels': compat_labels or ['Universal'],
            'variations': var_rows,
            'variationsProvided': bool(var_rows) or var_clear,
            'seller': target_seller,
            'isFeatured': is_featured_val,
        })

    to_create = sum(1 for p in prepared if p['existing'] is None)
    to_update = sum(1 for p in prepared if p['existing'] is not None)

    if errors or validate_only:
        status_code = 400 if errors else 200
        return JsonResponse({
            'success': len(errors) == 0,
            'valid': len(errors) == 0,
            'validateOnly': validate_only,
            'totalRows': len(raw_rows),
            'toCreate': to_create,
            'toUpdate': to_update,
            'createdCount': 0,
            'updatedCount': 0,
            'errors': errors,
            'preview': [
                {
                    'action': 'update' if item['existing'] else 'create',
                    'sku': item['sku'] or '',
                    'name': item['name'],
                    'category': item['category'].name,
                    'subcategory': item['subcategory'].name if item['subcategory'] else '',
                    'price': float(item['price']),
                    'stock': item['stock'],
                    'variationsCount': len(item['variations']),
                    'compatCount': len(item['compatStruct']),
                }
                for item in prepared[:25]
            ],
        }, status=status_code)

    created_count = 0
    updated_count = 0
    imported_ids: list[str] = []

    with transaction.atomic():
        for item in prepared:
            existing = item['existing']
            seller = item['seller']
            if existing:
                existing.sku = item['sku']
                existing.name = item['name']
                existing.brand = item['brand']
                existing.category = item['category']
                existing.subcategory = item['subcategory']
                existing.price = item['price']
                existing.original_price = item['originalPrice']
                existing.stock = item['stock']
                existing.image = item['image']
                existing.images = item['images']
                existing.description = item['description']
                existing.features = item['features']
                existing.specifications = item['specifications']
                existing.compatible_vehicles = item['compatLabels']
                if is_admin:
                    existing.is_featured = item['isFeatured']
                existing.save()
                prod = existing
                updated_count += 1
            else:
                pid = item['rowId'] or f'prod-{random.randint(1000, 99999)}'
                while Product.objects.filter(id=pid).exists():
                    pid = f'prod-{random.randint(1000, 99999)}'
                prod = Product.objects.create(
                    id=pid,
                    sku=item['sku'],
                    name=item['name'],
                    brand=item['brand'],
                    category=item['category'],
                    subcategory=item['subcategory'],
                    price=item['price'],
                    original_price=item['originalPrice'],
                    stock=item['stock'],
                    image=item['image'],
                    images=item['images'],
                    rating=4.8,
                    review_count=0,
                    description=item['description'],
                    features=item['features'],
                    specifications=item['specifications'],
                    compatible_vehicles=item['compatLabels'],
                    is_featured=item['isFeatured'],
                    seller=seller,
                    seller_name=seller.store_name if seller else 'Mesam Enterprises Direct',
                    dispatch_city=seller.city if seller else 'Lahore',
                    is_approved=True,
                )
                created_count += 1

            apply_compatibilities_and_variations(
                prod,
                compat_rows=item['compatStruct'] if item['compatStruct'] else None,
                compat_labels=item['compatLabels'] if item['compatStruct'] else None,
                variation_rows=item['variations'] if item['variationsProvided'] else None,
            )
            imported_ids.append(prod.id)

    return JsonResponse({
        'success': True,
        'valid': True,
        'validateOnly': False,
        'totalRows': len(raw_rows),
        'createdCount': created_count,
        'updatedCount': updated_count,
        'importedIds': imported_ids,
        'errors': [],
    }, status=200)
