/* Real photographs used for atmosphere (hero banners, feature cards). All are from Wikimedia Commons under
   free licences; files are resized and re-encoded (WebP, no metadata) in public/photos. Credits are shown
   on the About page and in public/photos/ATTRIBUTION.txt. Disease photos come from public/library instead. */

export interface Photo {
  src: string;
  /** Short description for screen readers (English; decorative uses pass alt=""). */
  alt: string;
  title: string;
  author: string;
  license: string;
  source: string;
}

export const PHOTOS = {
  terraces: {
    src: "/photos/terraces-khaplu.webp",
    alt: "Green terraced fields below the mountains of Khaplu valley, Ghanche",
    title: "Terraced fields of Khaplu valley",
    author: "Vasiq Eqbal",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Terraced_fields_of_Khaplu_valley.jpg",
  },
  potato: {
    src: "/photos/potato-naltar.webp",
    alt: "Potato fields in Naltar valley, Gilgit",
    title: "Potato fields, Naltar, Gilgit-Baltistan",
    author: "Thealimir",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Potato_Fields,_Naltar,_Gilgit_Baltistan.jpg",
  },
  wheat: {
    src: "/photos/wheat-gold.webp",
    alt: "Ripe golden wheat field",
    title: "Gold wheat fields in Pakistan",
    author: "Trecherouss Utopiia",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Gold_wheat_fields_in_Pakistan.jpg",
  },
  orchard: {
    src: "/photos/orchard-altit.webp",
    alt: "Apricot trees in blossom at Altit Fort, Hunza",
    title: "Royal Garden at Altit Fort, Hunza",
    author: "Ali Azlan",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Royal_Garden_at_Altit_Fort,_Hunza.jpg",
  },
  valley: {
    src: "/photos/hunza-valley.webp",
    alt: "Hunza valley with fields and orchards below the peaks",
    title: "Hunza valley view",
    author: "Naveedsharif",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Hunza_valley_view.jpg",
  },
  sowing: {
    src: "/photos/handarap-sowing.webp",
    alt: "Farmers sowing fields in Handarap valley, Ghizer",
    title: "Handarap valley: the sowing season",
    author: "Sanam Mir Ghazi",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Handarap_Valley-_the_sowing_season.jpg",
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;
