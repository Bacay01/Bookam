// Photos live in /public/images (originally from Unsplash, free licence).
// Swap these for each business's own photos when they sign up.
const img = (name: string) => `/images/${name}.jpg`;

export const photos = {
  heroBarber: img("hero-barber"),
  heroBraiding: img("hero-braiding"),
  heroGlam: img("hero-glam"),

  fadeCover: img("fade-republic-cover"),
  lowCut: img("service-low-cut"),
  skinFade: img("service-skin-fade"),
  beard: img("service-beard"),
  cutDye: img("service-cut-dye"),

  glowCover: img("glow-by-tolu-cover"),
  braids: img("service-braids"),
  wig: img("service-wig"),
  makeup: img("service-makeup"),
  silkPress: img("service-silk-press"),
};
