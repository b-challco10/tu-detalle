import { bannerConfig } from "@/lib/banner-config";

export default function LedBanner() {
  if (!bannerConfig.enabled) return null;

  const items = bannerConfig.messages.map((m, i) => (
    <span key={i} className="led-item">
      {m}
      <span className="led-heart" aria-hidden="true" />
    </span>
  ));

  return (
    <>
      <style>{`
        :root { --banner-h: 44px; }
        @media (max-width: 640px) { :root { --banner-h: 36px; } }
      `}</style>

      <div className="led-banner" role="region" aria-label="Novedades">
        <div className="led-screen">
          <div
            className="led-track"
            style={{ animationDuration: `${bannerConfig.speed}s` }}
          >
            <div className="led-group">{items}</div>
            <div className="led-group" aria-hidden="true">
              {items}
            </div>
            <div className="led-group" aria-hidden="true">
              {items}
            </div>
            <div className="led-group" aria-hidden="true">
              {items}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
