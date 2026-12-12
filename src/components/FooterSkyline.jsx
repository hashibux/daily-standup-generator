import skyline from "../assets/footer-skyline.jpg";
import skylineSm from "../assets/footer-skyline-900.jpg";

// ── FooterSkyline ───────────────────────────────────────────────────
// Full-bleed Dhaka night skyline as the page footer: fireworks over a
// rooftop city. No cards, no copy — just the scene, blended into the
// brand navy at the top edge.
export default function FooterSkyline() {
  return (
    <footer className="relative mt-10 w-full overflow-hidden" aria-hidden="true">
      <div className="relative">
        <img
          srcSet={`${skylineSm} 900w, ${skyline} 1800w`}
          sizes="100vw"
          src={skyline}
          alt=""
          loading="lazy"
          decoding="async"
          className="block h-[38vh] min-h-[240px] w-full object-cover object-bottom sm:h-auto sm:max-h-[52vh] sm:min-h-0"
        />
        {/* Soft blend into the app background so the band has no hard edge */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background to-transparent sm:h-24" />
      </div>
    </footer>
  );
}
