import { Category, Product, Order, CustomerUser, SellerProfile, CommissionLedger, SellerPayout } from '../types';
import { 
  heroCockpitImg, 
  seatCoversImg, 
  ceramicKitImg, 
  smartDashcamImg,
  jumpStarterImg,
  ledHeadlightsImg,
  wirelessMountImg,
  trunkOrganizerImg,
  carCoverImg,
  ambientLightsImg
} from '../assets/images';

export const INITIAL_SELLERS: SellerProfile[] = [
  {
    id: 'seller-mesam-direct',
    storeName: 'Mesam Enterprises Direct',
    storeSlug: 'mesam-direct',
    storePhone: '+92 300 1234567',
    supportEmail: 'support@mesamenterprises.pk',
    city: 'Lahore',
    dispatchAddress: 'Main Warehouse #4, Motorway Industrial Park, Lahore',
    cnicNumber: '35201-1234567-1',
    bankName: 'Meezan Bank Limited',
    bankAccountTitle: 'Mesam Enterprises PK',
    bankIban: 'PK86MEZN0001090104819201',
    status: 'approved',
    rating: 5.0,
    totalCompletedOrders: 84,
    createdAt: '2026-08-01T00:00:00Z'
  },
  {
    id: 'seller-apex-lahore',
    storeName: 'Apex Performance PK',
    storeSlug: 'apex-performance',
    storePhone: '+92 321 8847291',
    supportEmail: 'orders@apexperformance.pk',
    city: 'Lahore',
    dispatchAddress: 'Shop #18, Montgomery Road Auto Market, Lahore',
    cnicNumber: '35202-9847123-3',
    bankName: 'Habib Bank Limited (HBL)',
    bankAccountTitle: 'Apex Performance Store',
    bankIban: 'PK45HABB0018471029481729',
    status: 'approved',
    rating: 4.9,
    totalCompletedOrders: 42,
    createdAt: '2026-08-15T00:00:00Z'
  },
  {
    id: 'seller-karachi-hub',
    storeName: 'Karachi AutoTech Accessories',
    storeSlug: 'karachi-autotech',
    storePhone: '+92 333 4918274',
    supportEmail: 'contact@autotechkhi.com',
    city: 'Karachi',
    dispatchAddress: 'Plaza Auto Market, 2nd Floor, M.A. Jinnah Road, Karachi',
    cnicNumber: '42101-5829104-5',
    bankName: 'Bank Alfalah',
    bankAccountTitle: 'AutoTech Accessories Sindh',
    bankIban: 'PK12ALFH0003920184729104',
    status: 'approved',
    rating: 4.8,
    totalCompletedOrders: 31,
    createdAt: '2026-09-01T00:00:00Z'
  },
  {
    id: 'seller-islamabad-motors',
    storeName: 'Islamabad Motor Sparx',
    storeSlug: 'islamabad-motor-sparx',
    storePhone: '+92 312 9018472',
    supportEmail: 'sparx.isb@gmail.com',
    city: 'Islamabad',
    dispatchAddress: 'G-9 Markaz, Automotive Commercial Plaza, Islamabad',
    cnicNumber: '61101-4918273-7',
    bankName: 'Faysal Bank Limited',
    bankAccountTitle: 'Motor Sparx Hub',
    bankIban: 'PK67FAYS0029104829104829',
    status: 'pending_approval',
    rating: 4.7,
    totalCompletedOrders: 0,
    createdAt: '2026-10-20T11:30:00Z'
  }
];

export const CATEGORIES: Category[] = [
  {
    id: 'interior',
    name: 'Interior Accessories',
    description: 'Seat covers, steering grips, ergonomic cushions, and cabin organizers'
  },
  {
    id: 'exterior',
    name: 'Exterior Accessories',
    description: 'All-weather car covers, aerodynamic trims, door guards, and emblems'
  },
  {
    id: 'cleaning',
    name: 'Cleaning & Detailing',
    description: 'Ceramic paint sealants, high-density microfiber kits, and foam cannons'
  },
  {
    id: 'safety',
    name: 'Safety & Emergency',
    description: 'Smart digital tire inflators, jump starters, warning triangles, and first-aid kits'
  },
  {
    id: 'electronics',
    name: 'Electronics & Gadgets',
    description: 'Ultra HD 4K dashcams, magnetic Qi wireless fast chargers, and smart HUD meters'
  },
  {
    id: 'storage',
    name: 'Storage & Organization',
    description: 'Multi-compartment trunk organizers, seat-back hang bags, and console dividers'
  },
  {
    id: 'lighting',
    name: 'Lighting',
    description: 'High-lumen LED headlight conversions, interior ambient fiber kits, and fog projectors'
  },
  {
    id: 'car-care',
    name: 'Car Care',
    description: 'Ceramic spray wax, hydrophobic glass treatment, scratch repair, and leather balsam'
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    name: 'Executive Perforated Nappa Leather Seat Covers',
    category: 'interior',
    price: 189.99,
    originalPrice: 229.99,
    stock: 14,
    image: seatCoversImg,
    rating: 4.9,
    reviewCount: 42,
    description: 'Precision-tailored automotive seat covers crafted from breathable perforated Nappa leather. Engineered with built-in ergonomic lumbar support, side airbag compatibility, and quick-snap anchor straps for a snug factory-like fit.',
    features: [
      'Breathable perforated high-grade vegan Nappa leather',
      'Certified airbag release stitching seams',
      'Dual layer high-density memory foam padding',
      'Universal modular fit with anti-slip silicone backing',
      'Includes front pair & 60/40 split rear bench cover'
    ],
    specifications: {
      'Material': 'Perforated Nappa Synthetic Leather',
      'Airbag Safe': 'Yes (Side Deployable Certified)',
      'Waterproof': 'Yes (Stain resistant coating)',
      'Universal Fit': 'Sedans, SUVs, Crossovers & Trucks',
      'Warranty': '2 Years Limited'
    },
    compatibleVehicles: ['Universal', 'Toyota Corolla', 'Honda Civic', 'Hyundai Elantra', 'Toyota Camry', 'Kia Sportage'],
    isFeatured: true,
    sellerId: 'seller-mesam-direct',
    sellerName: 'Mesam Enterprises Direct',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-002',
    name: 'ApexShield 9H Ceramic Coating & Detailing Kit',
    category: 'cleaning',
    price: 64.50,
    originalPrice: 85.00,
    stock: 28,
    image: ceramicKitImg,
    rating: 4.8,
    reviewCount: 89,
    description: 'Professional grade 9H liquid quartz nanotech formula offering 36 months of hyper-hydrophobic paint protection. Repels dirt, acid rain, bird droppings, and light micro-scratches with an intense mirror gloss finish.',
    features: [
      'True 9H pencil hardness ceramic silica matrix',
      'Hyper-hydrophobic water contact angle >115°',
      'UV-blocking inhibitors prevent paint fading & oxidation',
      'Includes 50ml bottle, applicator block, and 4 micro-suede cloths',
      'Safe on clear coat, vinyl wraps, glass, and alloy wheels'
    ],
    specifications: {
      'Volume': '50ml (Enough for 2 standard sedans)',
      'Durability': 'Up to 3 Years / 36 Months',
      'Curing Time': '24 hours initial dry, 7 days full cure',
      'Application': 'Manual hand-applicator sponge',
      'Origin': 'Engineered Formulation'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: true,
    sellerId: 'seller-apex-lahore',
    sellerName: 'Apex Performance PK',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-003',
    name: 'VisionPro 4K Ultra-HD Dual Dashcam with Night Vision',
    category: 'electronics',
    price: 139.00,
    originalPrice: 169.99,
    stock: 19,
    image: smartDashcamImg,
    rating: 4.9,
    reviewCount: 64,
    description: 'Equipped with Sony STARVIS 2 sensor recording front 4K HDR and rear 1080p. Features 5GHz Wi-Fi app sync, GPS velocity tracking, emergency G-sensor impact lock, and continuous 24-hour parking surveillance.',
    features: [
      'Front 4K UHD (3840x2160) + Rear 1080p recording',
      'Sony STARVIS 2 night vision sensor with WDR aperture',
      'Built-in 5.8GHz Wi-Fi for instantaneous mobile download',
      'Intelligent 24H parking guard with time-lapse mode',
      'Supports up to 256GB Class 10 MicroSD cards'
    ],
    specifications: {
      'Resolution': 'Front 4K @ 30FPS, Rear 1080P @ 30FPS',
      'Viewing Angle': '170° Ultra-Wide Fisheye Distortion-Free',
      'Connectivity': '5GHz Wi-Fi & Integrated GPS',
      'Power Source': 'Supercapacitor (Heat & Cold Resistant)',
      'Display': '2.0-inch OLED IPS Screen'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: true,
    sellerId: 'seller-karachi-hub',
    sellerName: 'Karachi AutoTech Accessories',
    dispatchCity: 'Karachi',
    isApproved: true
  },
  {
    id: 'prod-004',
    name: 'StealthFit 7-Layer All-Weather Weatherproof Car Cover',
    category: 'exterior',
    price: 79.90,
    originalPrice: 99.00,
    stock: 8,
    image: carCoverImg,
    rating: 4.7,
    reviewCount: 38,
    description: 'Heavy duty 7-ply Oxford exterior with soft fleece inner lining that protects vehicle paint against hail, intense sun UV rays, snow, tree sap, and dust storms. Includes windproof wheel tie-downs and reflective safety strips.',
    features: [
      'Heavy-duty 210D ripstop Oxford outer shield',
      'Ultra-soft brushed cotton non-abrasive interior lining',
      'Driver door zipper access without removing entire cover',
      '4-point windproof wheel buckles and reinforced lock grommet',
      'High-visibility neon reflective warning stripes'
    ],
    specifications: {
      'Material': '7-Layer Multi-Composite Spunbond + PE + Aluminium',
      'Waterproof Rating': 'Up to 3000mm water column',
      'Size Options': 'Sedan M/L/XL, SUV Full Size',
      'Included': 'Storage duffel bag & steel cable padlock'
    },
    compatibleVehicles: ['Universal', 'Honda Civic', 'Toyota Corolla', 'Hyundai Tucson', 'Toyota Fortuner'],
    isFeatured: false,
    sellerId: 'seller-mesam-direct',
    sellerName: 'Mesam Enterprises Direct',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-005',
    name: 'VoltStrike 2000A Jump Starter & 150PSI Digital Inflator',
    category: 'safety',
    price: 115.00,
    originalPrice: 145.00,
    stock: 12,
    image: jumpStarterImg,
    rating: 4.9,
    reviewCount: 51,
    description: 'The ultimate roadside emergency tool: 2000A peak current to jump-start all gas or up to 8.0L diesel engines in seconds, paired with a high-accuracy 150PSI auto-stop digital tire inflator and 20,000mAh power bank.',
    features: [
      '2000A Peak Current jump starter (up to 40 starts on single charge)',
      '150 PSI cordless tire inflator with preset digital auto-stop',
      '20,000mAh high-capacity power bank with USB-C PD 45W fast charge',
      '400-lumen emergency strobe flashlight with SOS and warning beacon',
      'Spark-proof heavy duty smart clamps with polarity protection'
    ],
    specifications: {
      'Battery Capacity': '20,000mAh / 74Wh',
      'Peak Current': '2000 Amps',
      'Max Pressure': '150 PSI (Bar / KPa / Psi switchable)',
      'Operating Temp': '-20°C to 60°C',
      'Weight': '1.35 kg'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: true,
    sellerId: 'seller-apex-lahore',
    sellerName: 'Apex Performance PK',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-006',
    name: 'MagMount Pro 15W Qi2 Fast Wireless MagSafe Car Charger',
    category: 'electronics',
    price: 38.00,
    originalPrice: 48.00,
    stock: 22,
    image: wirelessMountImg,
    rating: 4.8,
    reviewCount: 77,
    description: 'Equipped with aerospace-grade neodymium N52 magnets for extreme bump resistance. Features 360-degree precision rotation, active semiconductor cooling fan to prevent phone overheating, and universal air vent hook.',
    features: [
      'Next-gen Qi2 15W certified wireless fast charging',
      '16 industrial-grade N52 neodymium magnetic ring',
      'Active silent turbofan cooling prevents thermal throttling',
      'Upgraded steel-core triangular air vent grip clamp',
      'Ambient subtle LED aura indicator for night docking'
    ],
    specifications: {
      'Input': '9V/2A, 12V/1.67A Type-C',
      'Output': '15W / 10W / 7.5W / 5W',
      'Compatibility': 'iPhone MagSafe & Android Qi2 (Metal ring included)',
      'Rotation': '360° Ball Joint'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: false,
    sellerId: 'seller-karachi-hub',
    sellerName: 'Karachi AutoTech Accessories',
    dispatchCity: 'Karachi',
    isApproved: true
  },
  {
    id: 'prod-007',
    name: 'ProCargo Collapsible Multi-Compartment Trunk Organizer',
    category: 'storage',
    price: 34.99,
    originalPrice: 45.00,
    stock: 17,
    image: trunkOrganizerImg,
    rating: 4.6,
    reviewCount: 33,
    description: 'Engineered with reinforced 1680D waterproof polyester and rigid partition boards. Features 3 spacious expandable cargo bays, 8 exterior mesh pockets, non-skid rubber base cleats, and heavy-duty aluminium alloy carry handles.',
    features: [
      'Heavy duty 1680D abrasion-proof Oxford fabric',
      'Dual removable sub-dividers to configure 1, 2, or 3 chambers',
      'Sub-floor non-slip grip strips prevent sliding on sharp turns',
      'Heavy duty aircraft aluminium alloy handles',
      'Folds flat down to 2-inch thickness when not in use'
    ],
    specifications: {
      'Capacity': '65 Litres (Expandable)',
      'Dimensions': '60cm x 37cm x 30cm',
      'Material': '1680D Ballistic Nylon + Composite PP Board',
      'Color': 'Graphite Carbon Black'
    },
    compatibleVehicles: ['Universal', 'All Vehicles', 'Hatchbacks', 'SUVs', 'Sedans'],
    isFeatured: false,
    sellerId: 'seller-mesam-direct',
    sellerName: 'Mesam Enterprises Direct',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-008',
    name: 'LumixPro 24,000LM Canbus LED Headlight Conversion Kit',
    category: 'lighting',
    price: 59.00,
    originalPrice: 75.00,
    stock: 15,
    image: ledHeadlightsImg,
    rating: 4.8,
    reviewCount: 46,
    description: 'Produces 24,000 Lumens of crystal clear 6000K pure white illumination with 400% higher road visibility than stock halogen bulbs. Built-in high-speed copper heat pipe cooling and error-free intelligent CANBUS decoder.',
    features: [
      '24,000 Lumens / 120W per pair with automotive custom CSP chips',
      'Razor-sharp cut-off beam pattern: No blinding oncoming drivers',
      'Active 12,000 RPM hydraulic whisper fan + vacuum copper tube',
      '99.8% CANBUS error-free driver with anti-flicker module',
      'Plug-and-play direct replacement for standard H4 / H7 / H11 / 9005'
    ],
    specifications: {
      'Color Temp': '6000K Pure Diamond White',
      'Brightness': '24,000 Lumens Total (12,000LM/Bulb)',
      'Lifespan': '> 50,000 Hours Continuous',
      'Waterproof': 'IP68 Submersible Grade',
      'Voltage': '12V-24V DC'
    },
    compatibleVehicles: ['Universal', 'Toyota Corolla', 'Honda Civic', 'Suzuki Swift', 'Toyota Hilux'],
    isFeatured: true,
    sellerId: 'seller-apex-lahore',
    sellerName: 'Apex Performance PK',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-009',
    name: 'AuraGlow 64-Color Symphony Interior Ambient Fiber Lights',
    category: 'lighting',
    price: 49.99,
    originalPrice: 65.00,
    stock: 20,
    image: ambientLightsImg,
    rating: 4.9,
    reviewCount: 58,
    description: 'Transform your vehicle cockpit into a luxury lounge. Includes 6-in-1 ultra-slim acrylic optical light bars with 64 dynamic RGBIC chasing modes, microphone sound sync to engine revs or music, and intuitive smartphone Bluetooth app.',
    features: [
      'Next-gen ultra-thin 1.2mm acrylic fiber light channels',
      'Symphony RGBIC dynamic dream-color chasing effects',
      'Smart audio sensor syncs light waves with music bass',
      'Bluetooth iOS / Android app control + wireless RF remote',
      'Hidden crease installation: Zero messy exposed cables'
    ],
    specifications: {
      'Channels': '6 Output Strips (Dashboard + 4 Doors + Center Console)',
      'Control Mode': 'App Control + Remote + Physical Button',
      'Voltage': '12V Cigarette Lighter or Fuse Tap',
      'Length': '1x 110cm + 5x 75cm acrylic bars'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: false,
    sellerId: 'seller-karachi-hub',
    sellerName: 'Karachi AutoTech Accessories',
    dispatchCity: 'Karachi',
    isApproved: true
  },
  {
    id: 'prod-010',
    name: 'HydroGloss Graphene Infused Quick Detailer & Sealant',
    category: 'car-care',
    price: 24.50,
    originalPrice: 32.00,
    stock: 35,
    image: ceramicKitImg,
    rating: 4.7,
    reviewCount: 62,
    description: 'Infused with atomized graphene platelets to create an electrostatic dust-repellent shield and extreme hydrophobic sheet. Spray and wipe in 10 minutes for instant wet-look shine and slick water beading.',
    features: [
      'Graphene-oxide matrix reduces paint surface heat and water spotting',
      'Streak-free formula safe on paint, glass, chrome, and trim',
      'Cuts wash drying time in half with rapid self-sheeting',
      'High-lubricity formula protects against light wipe-down marring',
      '500ml ergonomic spray bottle with fine atomization nozzle'
    ],
    specifications: {
      'Bottle Size': '500ml (16.9 fl oz)',
      'Protection Duration': 'Up to 6 Months per application',
      'Scent': 'Fresh Citrus Blossom',
      'Safe On': 'Ceramic Coated, Waxed, or Bare Paint'
    },
    compatibleVehicles: ['Universal', 'All Vehicles'],
    isFeatured: false,
    sellerId: 'seller-mesam-direct',
    sellerName: 'Mesam Enterprises Direct',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-011',
    name: 'AeroGuard Dynamic Carbon Pattern Door Sill Protectors',
    category: 'exterior',
    price: 19.99,
    originalPrice: 28.00,
    stock: 0,
    image: heroCockpitImg,
    rating: 4.5,
    reviewCount: 29,
    description: 'High-density 3D embossed carbon fiber textured sill strips engineered to shield door entry sills against shoe scuffs, scratches, and gravel paint chipping. Features 3M automotive adhesive.',
    features: [
      'Flexible 3D textured carbon fiber polymer',
      'Automotive grade 3M adhesive backing with heat bond',
      'Scuff-proof, UV-resistant, and high-pressure wash proof',
      'Includes 2 front sills (60cm) and 2 rear sills (40cm)'
    ],
    specifications: {
      'Pack': '4 Pieces (Front & Rear Doors)',
      'Dimensions': '2x 60x7cm, 2x 40x7cm',
      'Thickness': '1.2mm Heavy Duty',
      'Adhesion': 'Genuine 3M VHB'
    },
    compatibleVehicles: ['Universal', 'Honda Civic', 'Toyota Corolla', 'Suzuki Alto', 'Kia Sportage'],
    isFeatured: false,
    sellerId: 'seller-apex-lahore',
    sellerName: 'Apex Performance PK',
    dispatchCity: 'Lahore',
    isApproved: true
  },
  {
    id: 'prod-012',
    name: 'OBD-Link Smart Bluetooth 5.0 Vehicle Diagnostic Scanner',
    category: 'electronics',
    price: 42.00,
    originalPrice: 55.00,
    stock: 16,
    image: smartDashcamImg,
    rating: 4.9,
    reviewCount: 71,
    description: 'Plug directly into your car OBD2 port to read and clear Check Engine Lights (CEL) in seconds. Streams live telemetry including fuel efficiency, engine RPM, coolant temperature, boost PSI, and 0-100km/h sprint times.',
    features: [
      'Instant Diagnostic Trouble Code (DTC) scanner & reset',
      'Reads over 12,000 manufacturer specific fault codes',
      'Real-time HUD speedometer and live sensor telemetry graphs',
      'Compatible with Torque Pro, OBD Fusion, and Car Scanner apps',
      'Ultra low power standby: safe to leave plugged in 24/7'
    ],
    specifications: {
      'Interface': 'OBD-II 16-Pin Protocol (CAN / KWP / ISO)',
      'Connectivity': 'Bluetooth 5.0 Low Energy',
      'Compatibility': 'All 1996+ Petrol and 2004+ Diesel Vehicles',
      'Supported OS': 'iOS & Android'
    },
    compatibleVehicles: ['Universal', 'All 1996+ OBD2 Vehicles'],
    isFeatured: false,
    sellerId: 'seller-karachi-hub',
    sellerName: 'Karachi AutoTech Accessories',
    dispatchCity: 'Karachi',
    isApproved: true
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ME-8492',
    userId: 'user-mesam-01',
    items: [
      {
        productId: 'prod-001',
        productName: 'Executive Perforated Nappa Leather Seat Covers',
        productImage: seatCoversImg,
        price: 189.99,
        quantity: 1,
        sellerId: 'seller-mesam-direct',
        sellerName: 'Mesam Enterprises Direct',
        sellerOrderId: 'ME-8492-S1',
        commissionRate: 0.05,
        commissionAmount: 9.50
      },
      {
        productId: 'prod-002',
        productName: 'ApexShield 9H Ceramic Coating & Detailing Kit',
        productImage: ceramicKitImg,
        price: 64.50,
        quantity: 1,
        sellerId: 'seller-apex-lahore',
        sellerName: 'Apex Performance PK',
        sellerOrderId: 'ME-8492-S2',
        commissionRate: 0.05,
        commissionAmount: 3.23
      }
    ],
    totalAmount: 254.49,
    shippingFee: 500, // Rs. 250 per vendor parcel x 2 vendors
    discountAmount: 0,
    status: 'Shipped',
    paymentMethod: 'Cash on Delivery (COD)',
    paymentStatus: 'Pending Verification',
    shippingAddress: {
      fullName: 'Mesam Ali',
      email: 'mesamali159@gmail.com',
      phone: '+92 300 1234567',
      address: 'House #42, IT Campus Boulevard, BUITEMS City',
      city: 'Quetta',
      postalCode: '87300',
      notes: 'Call before delivery please.'
    },
    createdAt: '2026-10-02T14:20:00Z',
    trackingNumber: 'TCS-902184920PK',
    estimatedDelivery: '2026-10-06',
    statusHistory: [
      { status: 'Pending', timestamp: '2026-10-02 14:20', note: 'Order placed by customer via Cash on Delivery' },
      { status: 'Confirmed', timestamp: '2026-10-02 16:00', note: 'Order verified and split to 2 independent sellers' },
      { status: 'Processing', timestamp: '2026-10-03 09:30', note: 'Sellers packaging respective parcels' },
      { status: 'Shipped', timestamp: '2026-10-04 11:15', note: 'Parcels handed to couriers' }
    ],
    sellerOrders: [
      {
        id: 'ME-8492-S1',
        parentOrderId: 'ME-8492',
        sellerId: 'seller-mesam-direct',
        sellerStoreName: 'Mesam Enterprises Direct',
        dispatchCity: 'Lahore',
        items: [
          {
            productId: 'prod-001',
            productName: 'Executive Perforated Nappa Leather Seat Covers',
            productImage: seatCoversImg,
            price: 189.99,
            quantity: 1,
            sellerId: 'seller-mesam-direct',
            sellerName: 'Mesam Enterprises Direct',
            sellerOrderId: 'ME-8492-S1',
            commissionRate: 0.05,
            commissionAmount: 9.50
          }
        ],
        subtotalAmount: 189.99,
        shippingFee: 250,
        commissionRate: 0.05,
        commissionAmount: 9.50,
        sellerNetAmount: 180.49 + 250,
        status: 'shipped',
        courierName: 'TCS Express',
        trackingNumber: 'TCS-902184920PK',
        dispatchedAt: '2026-10-04T11:15:00Z',
        createdAt: '2026-10-02T14:20:00Z'
      },
      {
        id: 'ME-8492-S2',
        parentOrderId: 'ME-8492',
        sellerId: 'seller-apex-lahore',
        sellerStoreName: 'Apex Performance PK',
        dispatchCity: 'Lahore',
        items: [
          {
            productId: 'prod-002',
            productName: 'ApexShield 9H Ceramic Coating & Detailing Kit',
            productImage: ceramicKitImg,
            price: 64.50,
            quantity: 1,
            sellerId: 'seller-apex-lahore',
            sellerName: 'Apex Performance PK',
            sellerOrderId: 'ME-8492-S2',
            commissionRate: 0.05,
            commissionAmount: 3.23
          }
        ],
        subtotalAmount: 64.50,
        shippingFee: 250,
        commissionRate: 0.05,
        commissionAmount: 3.23,
        sellerNetAmount: 61.27 + 250,
        status: 'shipped',
        courierName: 'Trax Logistics',
        trackingNumber: 'TRAX-849201PK',
        dispatchedAt: '2026-10-04T12:00:00Z',
        createdAt: '2026-10-02T14:20:00Z'
      }
    ]
  },
  {
    id: 'ME-7815',
    userId: 'user-mesam-01',
    items: [
      {
        productId: 'prod-003',
        productName: 'VisionPro 4K Ultra-HD Dual Dashcam with Night Vision',
        productImage: smartDashcamImg,
        price: 139.00,
        quantity: 1,
        sellerId: 'seller-karachi-hub',
        sellerName: 'Karachi AutoTech Accessories',
        sellerOrderId: 'ME-7815-S1',
        commissionRate: 0.05,
        commissionAmount: 6.95
      }
    ],
    totalAmount: 139.00,
    shippingFee: 250,
    discountAmount: 0,
    status: 'Delivered',
    paymentMethod: 'Debit / Credit Card',
    paymentStatus: 'Paid',
    shippingAddress: {
      fullName: 'Mesam Ali',
      email: 'mesamali159@gmail.com',
      phone: '+92 300 1234567',
      address: 'House #42, IT Campus Boulevard, BUITEMS City',
      city: 'Quetta',
      postalCode: '87300'
    },
    createdAt: '2026-09-24T10:15:00Z',
    trackingNumber: 'TCS-781520119PK',
    estimatedDelivery: '2026-09-27',
    statusHistory: [
      { status: 'Pending', timestamp: '2026-09-24 10:15', note: 'Online payment received successfully' },
      { status: 'Confirmed', timestamp: '2026-09-24 11:00', note: 'Order approved' },
      { status: 'Processing', timestamp: '2026-09-24 14:00', note: 'QC inspection completed' },
      { status: 'Shipped', timestamp: '2026-09-25 09:00', note: 'Handed to courier' },
      { status: 'Delivered', timestamp: '2026-09-27 15:30', note: 'Delivered and signed by recipient' }
    ],
    sellerOrders: [
      {
        id: 'ME-7815-S1',
        parentOrderId: 'ME-7815',
        sellerId: 'seller-karachi-hub',
        sellerStoreName: 'Karachi AutoTech Accessories',
        dispatchCity: 'Karachi',
        items: [
          {
            productId: 'prod-003',
            productName: 'VisionPro 4K Ultra-HD Dual Dashcam with Night Vision',
            productImage: smartDashcamImg,
            price: 139.00,
            quantity: 1,
            sellerId: 'seller-karachi-hub',
            sellerName: 'Karachi AutoTech Accessories',
            sellerOrderId: 'ME-7815-S1',
            commissionRate: 0.05,
            commissionAmount: 6.95
          }
        ],
        subtotalAmount: 139.00,
        shippingFee: 250,
        commissionRate: 0.05,
        commissionAmount: 6.95,
        sellerNetAmount: 132.05 + 250,
        status: 'delivered',
        courierName: 'TCS Express',
        trackingNumber: 'TCS-781520119PK',
        dispatchedAt: '2026-09-25T09:00:00Z',
        deliveredAt: '2026-09-27T15:30:00Z',
        escrowReleaseDate: '2026-10-04T15:30:00Z',
        createdAt: '2026-09-24T10:15:00Z'
      }
    ]
  },
  {
    id: 'ME-9204',
    userId: 'user-ahmed-02',
    items: [
      {
        productId: 'prod-005',
        productName: 'VoltStrike 2000A Jump Starter & 150PSI Digital Inflator',
        productImage: jumpStarterImg,
        price: 115.00,
        quantity: 1,
        sellerId: 'seller-apex-lahore',
        sellerName: 'Apex Performance PK',
        sellerOrderId: 'ME-9204-S1',
        commissionRate: 0.05,
        commissionAmount: 5.75
      }
    ],
    totalAmount: 115.00,
    shippingFee: 250,
    discountAmount: 0,
    status: 'Processing',
    paymentMethod: 'Meezan Bank Transfer',
    paymentStatus: 'Paid',
    shippingAddress: {
      fullName: 'Ahmed Raza',
      email: 'ahmed.raza@example.com',
      phone: '+92 321 9876543',
      address: 'Flat 4B, Executive Heights, Gulberg III',
      city: 'Lahore',
      postalCode: '54000'
    },
    createdAt: '2026-10-04T18:00:00Z',
    trackingNumber: 'TCS-92044810PK',
    estimatedDelivery: '2026-10-08',
    statusHistory: [
      { status: 'Pending', timestamp: '2026-10-04 18:00', note: 'Order placed by customer' },
      { status: 'Confirmed', timestamp: '2026-10-04 19:30', note: 'Bank transfer receipt verified' },
      { status: 'Processing', timestamp: '2026-10-04 21:00', note: 'Allocated to seller Apex Performance' }
    ],
    sellerOrders: [
      {
        id: 'ME-9204-S1',
        parentOrderId: 'ME-9204',
        sellerId: 'seller-apex-lahore',
        sellerStoreName: 'Apex Performance PK',
        dispatchCity: 'Lahore',
        items: [
          {
            productId: 'prod-005',
            productName: 'VoltStrike 2000A Jump Starter & 150PSI Digital Inflator',
            productImage: jumpStarterImg,
            price: 115.00,
            quantity: 1,
            sellerId: 'seller-apex-lahore',
            sellerName: 'Apex Performance PK',
            sellerOrderId: 'ME-9204-S1',
            commissionRate: 0.05,
            commissionAmount: 5.75
          }
        ],
        subtotalAmount: 115.00,
        shippingFee: 250,
        commissionRate: 0.05,
        commissionAmount: 5.75,
        sellerNetAmount: 109.25 + 250,
        status: 'processing',
        createdAt: '2026-10-04T18:00:00Z'
      }
    ]
  }
];

export const INITIAL_COMMISSION_LEDGERS: CommissionLedger[] = [
  {
    id: 'comm-led-01',
    sellerOrderId: 'ME-7815-S1',
    sellerId: 'seller-karachi-hub',
    sellerStoreName: 'Karachi AutoTech Accessories',
    subtotal: 139.00,
    commissionRate: 0.05,
    platformFee: 6.95,
    sellerPayoutAmount: 132.05 + 250,
    status: 'available_for_payout', // 7 days passed since delivery on 2026-09-27
    availableAt: '2026-10-04T15:30:00Z',
    createdAt: '2026-09-24T10:15:00Z'
  },
  {
    id: 'comm-led-02',
    sellerOrderId: 'ME-8492-S1',
    sellerId: 'seller-mesam-direct',
    sellerStoreName: 'Mesam Enterprises Direct',
    subtotal: 189.99,
    commissionRate: 0.05,
    platformFee: 9.50,
    sellerPayoutAmount: 180.49 + 250,
    status: 'held_escrow',
    createdAt: '2026-10-02T14:20:00Z'
  },
  {
    id: 'comm-led-03',
    sellerOrderId: 'ME-8492-S2',
    sellerId: 'seller-apex-lahore',
    sellerStoreName: 'Apex Performance PK',
    subtotal: 64.50,
    commissionRate: 0.05,
    platformFee: 3.23,
    sellerPayoutAmount: 61.27 + 250,
    status: 'held_escrow',
    createdAt: '2026-10-02T14:20:00Z'
  },
  {
    id: 'comm-led-04',
    sellerOrderId: 'ME-9204-S1',
    sellerId: 'seller-apex-lahore',
    sellerStoreName: 'Apex Performance PK',
    subtotal: 115.00,
    commissionRate: 0.05,
    platformFee: 5.75,
    sellerPayoutAmount: 109.25 + 250,
    status: 'held_escrow',
    createdAt: '2026-10-04T18:00:00Z'
  }
];

export const INITIAL_SELLER_PAYOUTS: SellerPayout[] = [
  {
    id: 'payout-01',
    sellerId: 'seller-karachi-hub',
    sellerStoreName: 'Karachi AutoTech Accessories',
    amount: 5400.00,
    bankName: 'Bank Alfalah',
    bankAccountTitle: 'AutoTech Accessories Sindh',
    bankIban: 'PK12ALFH0003920184729104',
    ibftReference: '1LINK-IBFT-984710291',
    processedAt: '2026-09-20T16:00:00Z',
    notes: 'Bi-monthly cleared order settlements'
  }
];

export const INITIAL_USER: CustomerUser = {
  id: 'user-mesam-01',
  name: 'Mesam Ali',
  email: 'mesamali159@gmail.com',
  phone: '+92 300 1234567',
  address: 'House #42, IT Campus Boulevard, BUITEMS City',
  city: 'Quetta',
  isAdmin: true,
  role: 'admin',
  isSeller: true,
  sellerProfile: INITIAL_SELLERS[0],
  savedOrdersCount: 2
};

export const POPULAR_VEHICLES = [
  { make: 'Toyota', models: ['Corolla', 'Camry', 'Yaris', 'Fortuner', 'Hilux', 'Land Cruiser'] },
  { make: 'Honda', models: ['Civic', 'City', 'BR-V', 'Accord', 'CR-V'] },
  { make: 'Suzuki', models: ['Swift', 'Cultus', 'Alto', 'Wagon R', 'Jimny'] },
  { make: 'Hyundai', models: ['Elantra', 'Tucson', 'Sonata', 'Santa Fe'] },
  { make: 'Kia', models: ['Sportage', 'Picanto', 'Stonic', 'Sorento'] },
  { make: 'BMW', models: ['3 Series', '5 Series', 'X3', 'X5'] }
];

