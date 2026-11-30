export type ProductSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type ProductSilhouetteTag =
  | "Bell sleeves"
  | "Halter neck"
  | "Noodle strap"
  | "Corset back";

export interface ProductMediaItem {
  type: "image" | "video";
  src: string;
  poster?: string;
  alt: string;
  label: string;
}

export interface NoharaProduct {
  slug: string;
  name: string;
  category: string;
  priceLabel: string;
  shortDescription: string;
  editorialNote: string;
  neckline: string;
  sleeveStyle: string;
  backDetail: string;
  fabricNote: string;
  printPalette: string;
  fitGuidance: string;
  tags: ProductSilhouetteTag[];
  sizes: ProductSize[];
  featuredOn?: string;
  primaryImage: string;
  hoverImage: string;
  gallery: ProductMediaItem[];
  washCare: string[];
}

export const ALL_SIZES: ProductSize[] = ["XS", "S", "M", "L", "XL", "XXL"];

export const PRODUCTS: NoharaProduct[] = [
  {
    slug: "kalyani",
    name: "Kalyani Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Crimson botanical block print tailored with wide bell sleeves, a structured U neckline, and an adjustable corset lace up back.",
    editorialNote:
      "Rooted in vibrant crimson textile heritage, cut to skim the waist cleanly and pair naturally with everyday relaxed denim.",
    neckline: "Structured U neck",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Crimson red with ivory floral motifs",
    fitGuidance:
      "Fitted through the bust and waist with full corset tie adjustment across the back for a custom contoured fit.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    featuredOn: "@charuu.g and @kezei.ahhh",
    primaryImage: "/products/kalyani-front.jpg",
    hoverImage: "/products/kalyani-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/kalyani-front.jpg",
        alt: "Kalyani Short Kurti in crimson red botanical print worn with denim jeans",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/kalyani-back.jpg",
        alt: "Back detail of Kalyani Short Kurti showing the adjustable corset lace up ties",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/kalyani-side.jpg",
        alt: "Side silhouette of Kalyani Short Kurti highlighting side slits and sleeve drape",
        label: "Side profile",
      },
      {
        type: "image",
        src: "/products/kalyani-alt.jpg",
        alt: "Outdoor sunlit portrait wearing Kalyani Short Kurti",
        label: "Daylight fit",
      },
      {
        type: "video",
        src: "/reels/kalyani.mp4",
        poster: "/products/kalyani-front.jpg",
        alt: "Kalyani Short Kurti movement showcase reel",
        label: "Reel video",
      },
    ],
    washCare: [
      "Gentle cold hand wash separately to preserve natural crimson dye richness",
      "Dry flat or hang in shade away from harsh direct afternoon sun",
      "Steam or press on medium warmth from the reverse side",
    ],
  },
  {
    slug: "duah",
    name: "Duah Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Deep espresso and burgundy Ajrakh medallion kurti featuring a clean V neckline, flowing bell sleeves, and a sculpted corset back.",
    editorialNote:
      "Rich earthy Ajrakh tones meet sharp tailoring in a piece designed to anchor campus days, gallery stops, and golden hour walks.",
    neckline: "Tailored V neck",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Espresso charcoal with warm beige and wine Ajrakh motifs",
    fitGuidance:
      "Framed at the collarbone with a flattering V line while corset lacing adapts comfortably across the waist.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    featuredOn: "@novaa_varghese and @roshnihkrishnan",
    primaryImage: "/products/duah-look-front.jpg",
    hoverImage: "/products/duah-look-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/duah-look-front.jpg",
        alt: "Duah Short Kurti in Ajrakh medallion print with V neck and bell sleeves",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/duah-look-back.jpg",
        alt: "Back detail of Duah Short Kurti showing full corset lace up ties",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/duah-look-side.jpg",
        alt: "Side profile of Duah Short Kurti in warm late afternoon sunlight",
        label: "Side profile",
      },
      {
        type: "image",
        src: "/products/duah-look-pose.jpg",
        alt: "Editorial look highlighting Duah Short Kurti bell sleeve drape",
        label: "Sleeve drape",
      },
      {
        type: "image",
        src: "/products/duah-look-cover.jpg",
        alt: "Duah drop campaign editorial cover",
        label: "Drop cover",
      },
    ],
    washCare: [
      "Hand wash cold with similar dark shades",
      "Do not bleach or soak overnight",
      "Warm iron on reverse side",
    ],
  },
  {
    slug: "noor",
    name: "Noor Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Midnight and dusty rose paisley block printed kurti cut with a deep U neckline, flared sleeves, and a contoured corset back.",
    editorialNote:
      "Soft paisley flow balanced by crisp hip length tailoring and adjustable back ties, captured in golden hour light and street motion.",
    neckline: "Deep U neck",
    sleeveStyle: "Long flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Charcoal slate with muted terracotta and rose paisley",
    fitGuidance:
      "True to size waist shaping with back corset lacing and subtle side slits over wide leg denim or trousers.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    featuredOn: "@roshnihkrishnan and @kezei.ahhh",
    primaryImage: "/products/noor-front.jpg",
    hoverImage: "/products/noor-corset-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/noor-front.jpg",
        alt: "Noor Short Kurti in midnight paisley print in golden hour light",
        label: "Portrait view",
      },
      {
        type: "image",
        src: "/products/noor-corset-back.jpg",
        alt: "Noor Short Kurti back detail showing criss-cross corset lace up ties",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/noor-alt.jpg",
        alt: "Noor Short Kurti showing U neckline and flared sleeves",
        label: "Neckline detail",
      },
      {
        type: "image",
        src: "/products/noor-daylight.jpg",
        alt: "Daylight portrait wearing Noor Short Kurti",
        label: "Golden hour",
      },
      {
        type: "image",
        src: "/products/noor-full.jpg",
        alt: "Full length street styling of Noor Short Kurti with wide trousers",
        label: "Full length",
      },
      {
        type: "video",
        src: "/reels/noor-cinema.mp4",
        poster: "/editorial/noor-cinema-cover.jpg",
        alt: "In Real Life campaign reel featuring Noor Short Kurti",
        label: "Cinema reel",
      },
    ],
    washCare: [
      "Gentle cold hand wash",
      "Dry in shade to maintain muted paisley contrast",
      "Steam press on medium heat",
    ],
  },
  {
    slug: "meher",
    name: "Meher Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Midnight lotus motif kurti accented in warm mustard ochre and muted rose, finished with a clean V neckline and softly flared sleeves.",
    editorialNote:
      "A botanical motif set against deep ink ground, bringing crisp contrast to everyday black trousers and indigo denim.",
    neckline: "Tailored V neck",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Tailored contoured fit",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Ink black with mustard ochre and rose lotus print",
    fitGuidance:
      "Structured through the shoulders and waist with generous sleeve ease from elbow to wrist.",
    tags: ["Bell sleeves"],
    sizes: ALL_SIZES,
    primaryImage: "/products/meher-front.jpg",
    hoverImage: "/products/meher-street.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/meher-front.jpg",
        alt: "Meher Short Kurti in black with ochre and rose lotus block print",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/meher-street.jpg",
        alt: "Outdoor campaign frame of Meher Short Kurti featured in Nohara viral reel",
        label: "Campaign still",
      },
    ],
    washCare: [
      "Gentle cold wash separately",
      "Avoid harsh detergents or tumble drying",
      "Iron inside out at medium heat",
    ],
  },
  {
    slug: "zalima",
    name: "Zalima Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Charcoal and ivory mandala printed sleeveless kurti crafted with slender noodle straps, an open back, and a corset lace up finish.",
    editorialNote:
      "Built with clean contrast block geometry, blending street energy with artisanal Indian craft for warm afternoons and late evenings.",
    neckline: "Straight contoured neckline",
    sleeveStyle: "Sleeveless noodle strap",
    backDetail: "Open back with corset tie",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Onyx charcoal with cream mandala print",
    fitGuidance:
      "Cinched silhouette with adjustable shoulder straps and open corset back ties so you can tailor bust and waist tension.",
    tags: ["Noodle strap", "Corset back"],
    sizes: ALL_SIZES,
    primaryImage: "/products/zalima-front.jpg",
    hoverImage: "/products/zalima-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/zalima-front.jpg",
        alt: "Zalima Short Kurti in onyx charcoal mandala print styled outdoors",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/zalima-back.jpg",
        alt: "Open back corset lace up detailing on Zalima Short Kurti",
        label: "Open corset back",
      },
      {
        type: "image",
        src: "/products/zalima-street.jpg",
        alt: "Street styling of Zalima Short Kurti against graffiti wall with wide denim",
        label: "Street look",
      },
      {
        type: "image",
        src: "/products/zalima-studio.jpg",
        alt: "Full torso fit of Zalima Short Kurti styled with wide leg trousers",
        label: "Fit silhouette",
      },
      {
        type: "image",
        src: "/products/zalima-poster.jpg",
        alt: "Zalima campaign lookbook frame",
        label: "Lookbook cover",
      },
      {
        type: "video",
        src: "/reels/zalima-street.mp4",
        poster: "/products/zalima-street.jpg",
        alt: "Zalima streetwear styling reel",
        label: "Street reel",
      },
    ],
    washCare: [
      "Cold gentle wash with mild detergent",
      "Avoid wringing around the delicate noodle straps and back eyelets",
      "Line dry in shade and light steam before wear",
    ],
  },
  {
    slug: "chandhini",
    name: "Chandhini Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Jet black and crimson diamond geometric kurti tailored with fine noodle straps and a backless lace up corset back for close waist definition.",
    editorialNote:
      "Styled across sunlit courts and lakeside sunsets by Nohara creators, uniting bold diamond weave motifs with crisp proportions.",
    neckline: "Straight contoured neckline",
    sleeveStyle: "Sleeveless noodle strap",
    backDetail: "Backless with corset tie",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Jet black with crimson and ivory diamond motifs",
    fitGuidance:
      "Customizable waist cinch via back corset lacing; pairs with both denim shorts and wide linen trousers.",
    tags: ["Noodle strap", "Corset back"],
    sizes: ALL_SIZES,
    featuredOn: "@vismayasasikumar and @theerrthaah",
    primaryImage: "/products/chandhini-front.jpg",
    hoverImage: "/products/vismaya-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/chandhini-front.jpg",
        alt: "Chandhini Short Kurti styled with denim shorts and sneakers",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/vismaya-back.jpg",
        alt: "Corset lace up back detail on Chandhini Short Kurti",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/vismaya-front.jpg",
        alt: "Lakeside editorial front angle of Chandhini Short Kurti",
        label: "Lakeside fit",
      },
      {
        type: "image",
        src: "/products/theertha-look.jpg",
        alt: "Streetwear styling of Chandhini Short Kurti by Theertha",
        label: "Creator look",
      },
      {
        type: "image",
        src: "/products/chandhini-detail.jpg",
        alt: "Closeup of Chandhini black and crimson geometric diamond print",
        label: "Print detail",
      },
      {
        type: "image",
        src: "/products/chandhini-cover.jpg",
        alt: "Official Chandhini campaign cover frame",
        label: "Drop cover",
      },
      {
        type: "video",
        src: "/reels/chandhini.mp4",
        poster: "/products/chandhini-front.jpg",
        alt: "Chandhini street drop reel",
        label: "Campaign reel",
      },
      {
        type: "video",
        src: "/reels/theertha.mp4",
        poster: "/products/theertha-look.jpg",
        alt: "Creator reel featuring Chandhini Short Kurti",
        label: "Creator reel",
      },
    ],
    washCare: [
      "Cold hand wash inside out",
      "Untie corset lacing loosely before washing",
      "Dry flat in shade",
    ],
  },
  {
    slug: "gulabi",
    name: "Gulabi Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Rich crimson semi-Ajrakh block print paired with a flattering square neckline, flaring bell sleeves, and a structured corset-back detail.",
    editorialNote:
      "Classic Ajrakh medallions scaled for an expressive square cut collar that frames oxidized jewelry effortlessly.",
    neckline: "Square neckline",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Crimson maroon with ivory and charcoal semi-Ajrakh motifs",
    fitGuidance:
      "Structured square bust line with adjustable back corset ties for a tailored waist shape.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    primaryImage: "/products/gulabi-front.jpg",
    hoverImage: "/products/gulabi-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/gulabi-front.jpg",
        alt: "Gulabi Short Kurti in semi-Ajrakh print styled with flowing white skirt",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/gulabi-back.jpg",
        alt: "Square back neckline and corset waist detailing on Gulabi Short Kurti",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/gulabi-side.jpg",
        alt: "Side silhouette of Gulabi Short Kurti showing sleeve flare and hip slits",
        label: "Side silhouette",
      },
      {
        type: "image",
        src: "/products/gulabi-cover.jpg",
        alt: "Official Gulabi drop editorial cover",
        label: "Drop cover",
      },
      {
        type: "image",
        src: "/products/gulabi-duo.jpg",
        alt: "Gulabi paired beside Mastani in daylight garden lookbook",
        label: "Lookbook duo",
      },
      {
        type: "video",
        src: "/reels/gulabi.mp4",
        poster: "/products/gulabi-front.jpg",
        alt: "Gulabi Short Kurti outdoor motion reel",
        label: "Reel video",
      },
    ],
    washCare: [
      "Gentle cold hand wash separately",
      "Dry flat in shade away from harsh midday sunlight",
      "Steam press on medium heat from the reverse",
    ],
  },
  {
    slug: "mastani",
    name: "Mastani Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Rich wine-maroon floral block print tailored with a flattering V-neckline, elegant bell sleeves, and a structured corset-back detail.",
    editorialNote:
      "Drenched in Nohara's signature maroon hue, bringing graceful traditional floral warmth to tailored wide leg trousers.",
    neckline: "Flattering V neck",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Deep wine maroon with sand and ink floral print",
    fitGuidance:
      "Clean V neckline elongates the frame while corset lacing contours gently at the lower back.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    featuredOn: "@_angeline.viola_",
    primaryImage: "/products/mastani-front.jpg",
    hoverImage: "/products/mastani-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/mastani-front.jpg",
        alt: "Mastani Short Kurti in wine-maroon floral print styled with dark trousers",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/mastani-back.jpg",
        alt: "Side-back corset tie and hip slit detailing on Mastani Short Kurti",
        label: "Corset back",
      },
      {
        type: "image",
        src: "/products/mastani-portrait.jpg",
        alt: "Closeup fit portrait of Mastani Short Kurti V neckline and sleeves",
        label: "Neckline fit",
      },
      {
        type: "image",
        src: "/products/mastani-daylight.jpg",
        alt: "Customer daylight styling of Mastani Short Kurti",
        label: "Customer look",
      },
      {
        type: "image",
        src: "/products/mastani-cover.jpg",
        alt: "Official Mastani drop campaign cover",
        label: "Drop cover",
      },
      {
        type: "video",
        src: "/reels/mastani.mp4",
        poster: "/products/mastani-front.jpg",
        alt: "Mastani Short Kurti campaign reel",
        label: "Reel video",
      },
    ],
    washCare: [
      "Cold gentle wash with mild detergent",
      "Avoid soaking overnight to keep maroon dye vibrant",
      "Steam lightly inside out",
    ],
  },
  {
    slug: "sheela",
    name: "Sheela Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Classic indigo botanical vine block print tailored with a flattering halter neckline, backless corset tie, and sleek fitted silhouette.",
    editorialNote:
      "Crafted for crisp statement styling, uniting clean hand-blocked indigo vines with an open halter back.",
    neckline: "Halter neckline",
    sleeveStyle: "Sleeveless backless",
    backDetail: "Backless with corset tie",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Deep indigo blue with ivory botanical vine print",
    fitGuidance:
      "Sleek contoured cut with adjustable halter tie at the nape and lace-up waist cinch across the back.",
    tags: ["Halter neck", "Corset back"],
    sizes: ALL_SIZES,
    primaryImage: "/products/sheela-front.jpg",
    hoverImage: "/products/sheela-back.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/sheela-front.jpg",
        alt: "Sheela Short Kurti in indigo block print with plunging V halter neckline",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/sheela-back.jpg",
        alt: "Open backless halter and corset lace up detailing on Sheela Short Kurti",
        label: "Backless halter",
      },
      {
        type: "image",
        src: "/products/sheela-street.jpg",
        alt: "Full length street styling of Sheela Short Kurti with white wide leg pants",
        label: "Street look",
      },
      {
        type: "image",
        src: "/products/sheela-detail.jpg",
        alt: "Close up of classic indigo botanical block print fabric",
        label: "Print detail",
      },
      {
        type: "image",
        src: "/products/sheela-cover.jpg",
        alt: "Official Sheela drop editorial cover",
        label: "Drop cover",
      },
      {
        type: "video",
        src: "/reels/sheela.mp4",
        poster: "/products/sheela-street.jpg",
        alt: "Sheela Short Kurti campaign reel",
        label: "Reel video",
      },
    ],
    washCare: [
      "Gentle cold hand wash separately due to natural indigo dye",
      "Dry in shade away from direct sunlight",
      "Light iron on reverse side",
    ],
  },
  {
    slug: "roohi",
    name: "Roohi Short Kurti",
    category: "Signature Drop",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Nohara's debut mustard botanical block print tailored with a flattering square neckline, flowing bell sleeves, and a corset-back finish.",
    editorialNote:
      "Where Nohara began: warm turmeric-mustard cotton illuminated by crimson florals and crisp everyday drape.",
    neckline: "Square neckline",
    sleeveStyle: "Flared bell sleeves",
    backDetail: "Corset lace up back",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Warm mustard yellow with crimson and ink floral motifs",
    fitGuidance:
      "Relaxed shoulder ease with wide square collar and back corset lacing for a defined natural waist.",
    tags: ["Bell sleeves", "Corset back"],
    sizes: ALL_SIZES,
    primaryImage: "/products/roohi-market.jpg",
    hoverImage: "/products/roohi-front.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/roohi-market.jpg",
        alt: "Roohi Short Kurti styled outdoors in sunlit market with white skirt",
        label: "Full look",
      },
      {
        type: "image",
        src: "/products/roohi-front.jpg",
        alt: "Roohi Short Kurti in mustard yellow floral print showing square neckline",
        label: "Portrait view",
      },
      {
        type: "image",
        src: "/products/roohi-side.jpg",
        alt: "Daylight side angle of Roohi Short Kurti highlighting flared bell sleeves",
        label: "Side profile",
      },
      {
        type: "image",
        src: "/products/roohi-back-detail.jpg",
        alt: "Corset lace up back and side slit closeup on Roohi Short Kurti",
        label: "Corset detailing",
      },
      {
        type: "image",
        src: "/products/roohi-cover.jpg",
        alt: "Official Roohi debut drop cover",
        label: "Debut cover",
      },
      {
        type: "video",
        src: "/reels/roohi.mp4",
        poster: "/products/roohi-front.jpg",
        alt: "Roohi debut campaign reel",
        label: "Reel video",
      },
    ],
    washCare: [
      "Gentle cold hand wash",
      "Dry in shade to retain warm mustard brilliance",
      "Warm iron inside out",
    ],
  },
  {
    slug: "ivory-diamond-bell",
    name: "Ivory Geometric Bell Sleeve Kurti",
    category: "Creator Lookbook",
    priceLabel: "₹{{price}}",
    shortDescription:
      "Crisp ivory and cocoa geometric block printed short kurti featuring sweeping bell sleeves, side vents, and a balanced flared hemline.",
    editorialNote:
      "High contrast diamond geometry against light ivory fabric gives every movement a clean architectural drape.",
    neckline: "Wide contoured U neck",
    sleeveStyle: "Sweeping bell sleeves",
    backDetail: "Tailored contoured silhouette",
    fabricNote: "{{fabricSpec}}",
    printPalette: "Warm ivory ground with espresso brown diamond blocks",
    fitGuidance:
      "Slim through the torso with side slits at the hip for unrestricted movement with wide leg trousers or denim.",
    tags: ["Bell sleeves"],
    sizes: ALL_SIZES,
    featuredOn: "@charuu.g",
    primaryImage: "/products/charu-front.jpg",
    hoverImage: "/products/charu-side.jpg",
    gallery: [
      {
        type: "image",
        src: "/products/charu-front.jpg",
        alt: "Ivory Geometric Bell Sleeve Kurti styled with charcoal denim",
        label: "Front view",
      },
      {
        type: "image",
        src: "/products/charu-side.jpg",
        alt: "Side slit and hem length view of Ivory Geometric Bell Sleeve Kurti",
        label: "Side slit view",
      },
      {
        type: "image",
        src: "/products/charu-close.jpg",
        alt: "Sleeves and diamond pattern closeup",
        label: "Sleeve volume",
      },
      {
        type: "image",
        src: "/products/charu-angle.jpg",
        alt: "Three quarter view of Ivory Geometric Bell Sleeve Kurti",
        label: "Three quarter view",
      },
      {
        type: "image",
        src: "/products/charu-pose.jpg",
        alt: "Relaxed styling shot in Ivory Geometric Bell Sleeve Kurti",
        label: "Movement fit",
      },
    ],
    washCare: [
      "Cold wash separately from dark fabrics",
      "Mild liquid detergent recommended",
      "Steam press while slightly damp",
    ],
  },
];

export interface ReelShowcaseItem {
  id: string;
  title: string;
  subtitle: string;
  videoSrc: string;
  posterSrc: string;
  productSlug: string;
  credit: string;
}

export const REEL_ITEMS: ReelShowcaseItem[] = [
  {
    id: "reel-kalyani",
    title: "Kalyani in daylight",
    subtitle: "Bell sleeves, U neck, and custom corset back lacing in crimson botanical print.",
    videoSrc: "/reels/kalyani.mp4",
    posterSrc: "/products/kalyani-front.jpg",
    productSlug: "kalyani",
    credit: "@nohara.in · @charuu.g",
  },
  {
    id: "reel-sheela",
    title: "Sheela indigo halter",
    subtitle: "Backless indigo vine block-printed kurti moving from shaded lanes to open daylight.",
    videoSrc: "/reels/sheela.mp4",
    posterSrc: "/products/sheela-street.jpg",
    productSlug: "sheela",
    credit: "@nohara.in · 7,112 likes",
  },
  {
    id: "reel-noor",
    title: "Noor in real life",
    subtitle: "Cinema reel capturing midnight paisley movement from street walks to evening frames.",
    videoSrc: "/reels/noor-cinema.mp4",
    posterSrc: "/editorial/noor-cinema-cover.jpg",
    productSlug: "noor",
    credit: "@nohara.in · @kezei.ahhh",
  },
  {
    id: "reel-theertha",
    title: "Chandhini streetwear",
    subtitle: "Noodle strap diamond kurti styled with denim shorts, oxidized silver, and court energy.",
    videoSrc: "/reels/theertha.mp4",
    posterSrc: "/products/theertha-look.jpg",
    productSlug: "chandhini",
    credit: "@theerrthaah · 5,254 likes",
  },
  {
    id: "reel-gulabi",
    title: "Gulabi semi-Ajrakh",
    subtitle: "Square neck crimson block print paired with crisp white skirts in golden sunlight.",
    videoSrc: "/reels/gulabi.mp4",
    posterSrc: "/products/gulabi-front.jpg",
    productSlug: "gulabi",
    credit: "@nohara.in · @kezei.ahhh",
  },
  {
    id: "reel-roohi",
    title: "Roohi · Our first piece",
    subtitle: "Nohara's debut mustard botanical square-neck silhouette in bright street daylight.",
    videoSrc: "/reels/roohi.mp4",
    posterSrc: "/products/roohi-front.jpg",
    productSlug: "roohi",
    credit: "@nohara.in · Debut drop",
  },
];

export interface SizeGuideRow {
  size: ProductSize;
  chest: string;
  waist: string;
  length: string;
}

export const SIZE_GUIDE_ROWS: SizeGuideRow[] = [
  { size: "XS", chest: "{{chestXS}}", waist: "{{waistXS}}", length: "{{lengthXS}}" },
  { size: "S", chest: "{{chestS}}", waist: "{{waistS}}", length: "{{lengthS}}" },
  { size: "M", chest: "{{chestM}}", waist: "{{waistM}}", length: "{{lengthM}}" },
  { size: "L", chest: "{{chestL}}", waist: "{{waistL}}", length: "{{lengthL}}" },
  { size: "XL", chest: "{{chestXL}}", waist: "{{waistXL}}", length: "{{lengthXL}}" },
  { size: "XXL", chest: "{{chestXXL}}", waist: "{{waistXXL}}", length: "{{lengthXXL}}" },
];

export function getProductBySlug(slug: string): NoharaProduct | undefined {
  const normalized = slug === "crimson-diamond-corset" ? "chandhini" : slug;
  return PRODUCTS.find((p) => p.slug === normalized);
}
