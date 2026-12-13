"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { motion } from "framer-motion";

type Concept = "signature" | "commerce" | "studio";

const concepts = {
  signature: {
    number: "01",
    eyebrow: "INDEPENDENT DIGITAL STUDIO · SHIMLA / WORLDWIDE",
    name: "Aman Digital Solutions",
    title: <>We build digital<br /><span>experiences</span> that<br />move businesses.</>,
    description: "Strategy, design and engineering come together to turn ambitious ideas into useful digital products.",
    accent: "#eaff56",
    accentSoft: "rgba(234,255,86,.18)",
    background: "#090b0a",
    muted: "#a4aaa0",
    panel: "#111612",
    border: "rgba(234,255,86,.16)",
    tag: "THE SIGNATURE EXPERIENCE",
    primary: "Start a project",
    visual: "workspace",
    projects: [
      { name: "Mechanic Near You", type: "Automotive · Australia", label: "01 / SERVICE PLATFORM", color: "#eaff56" },
      { name: "Car Battery Services", type: "Mobile automotive · Australia", label: "02 / LOCAL BUSINESS", color: "#b6c8ff" },
    ],
  },
  commerce: {
    number: "02",
    eyebrow: "DIGITAL COMMERCE · PRODUCT EXPERIENCE",
    name: "FORME / OBJECTS",
    title: <>Make room for<br /><span>better things.</span></>,
    description: "A considered commerce experience where product storytelling, tactile detail and effortless checkout work as one.",
    accent: "#e8a66b",
    accentSoft: "rgba(232,166,107,.2)",
    background: "#f2eee7",
    muted: "#77736d",
    panel: "#fffaf2",
    border: "rgba(75,54,35,.14)",
    tag: "THE COMMERCE CONCEPT",
    primary: "Explore the collection",
    visual: "commerce",
    projects: [
      { name: "Objects for everyday", type: "Curated home essentials", label: "01 / PRODUCT STORY", color: "#d58c56" },
      { name: "Made to be kept", type: "Thoughtful design goods", label: "02 / EDITORIAL SHOP", color: "#788b72" },
    ],
  },
  studio: {
    number: "03",
    eyebrow: "ARCHITECTURE · CREATIVE PRACTICE",
    name: "ATELIER / NORTH",
    title: <>Space to think.<br /><span>Room to grow.</span></>,
    description: "A digital home for a modern creative practice — confident typography, expressive space and a portfolio that feels as considered as the work.",
    accent: "#9b8cff",
    accentSoft: "rgba(155,140,255,.2)",
    background: "#0b0d19",
    muted: "#a5a8bc",
    panel: "#14172a",
    border: "rgba(155,140,255,.2)",
    tag: "THE CREATIVE BUSINESS CONCEPT",
    primary: "Discuss a project",
    visual: "architecture",
    projects: [
      { name: "The quiet residence", type: "Residential · Concept study", label: "01 / RESIDENTIAL", color: "#b5a9ff" },
      { name: "A softer workspace", type: "Commercial · Concept study", label: "02 / WORKPLACE", color: "#82d5d0" },
    ],
  },
} as const;

function WorkspaceVisual({ theme }: { theme: Concept }) {
  if (theme === "commerce") {
    return (
      <div className="concept-product-stage">
        <div className="concept-product-orbit orbit-one" />
        <div className="concept-product-orbit orbit-two" />
        <div className="concept-product-shadow" />
        <div className="concept-product-box">
          <div className="concept-box-top" />
          <div className="concept-box-label"><span>FORME</span><small>OBJECT Nº 04</small></div>
        </div>
        <div className="concept-product-bottle"><i /><b>FORME<br />STUDIO</b></div>
        <div className="concept-product-chip chip-top">NEW / 2026</div>
        <div className="concept-product-chip chip-bottom">DESIGNED TO LAST</div>
      </div>
    );
  }

  if (theme === "studio") {
    return (
      <div className="concept-architecture-stage">
        <div className="concept-arch-grid" />
        <div className="concept-arch-platform platform-back" />
        <div className="concept-arch-platform platform-front" />
        <div className="concept-arch-wall wall-left" />
        <div className="concept-arch-wall wall-right" />
        <div className="concept-arch-opening" />
        <div className="concept-arch-sun" />
        <div className="concept-arch-caption">FORM / LIGHT / SPACE</div>
        <div className="concept-arch-index">FIG. 01 — SPATIAL STUDY</div>
      </div>
    );
  }

  return (
    <div className="concept-workspace-stage">
      <div className="concept-stage-glow" />
      <div className="concept-floating-label label-a">DESIGN SYSTEM <b>● LIVE</b></div>
      <div className="concept-floating-label label-b">BUILT FOR PEOPLE ↗</div>
      <div className="concept-browser browser-back">
        <div className="concept-browser-bar"><i /><i /><i /><span>carbatteryservices.com.au</span></div>
        <div className="concept-browser-content battery-preview">
          <div className="preview-kicker">MOBILE BATTERY SERVICE</div>
          <div className="preview-heading">Back on the<br /><em>road, faster.</em></div>
          <div className="preview-line" />
          <div className="preview-pill">BOOK A SERVICE ↗</div>
          <div className="preview-car-shape"><div /></div>
        </div>
      </div>
      <div className="concept-browser browser-front">
        <div className="concept-browser-bar"><i /><i /><i /><span>mechanicnearyou.com.au</span></div>
        <div className="concept-browser-content mechanic-preview">
          <div className="preview-kicker">MOBILE MECHANIC · MELBOURNE WEST</div>
          <div className="preview-heading">We come to<br /><em>your driveway.</em></div>
          <div className="preview-line" />
          <div className="preview-pill">BOOK A MECHANIC ↗</div>
          <div className="preview-stat"><b>01</b><span>LOCAL SERVICE<br />EXPERIENCE</span></div>
        </div>
      </div>
      <div className="concept-orbit orbit-a" />
      <div className="concept-orbit orbit-b" />
      <div className="concept-stage-stamp"><span>ADS</span><small>DESIGN<br />ENGINEER<br />DELIVER</small></div>
    </div>
  );
}

export default function ThreeDConceptPage({ concept }: { concept: Concept }) {
  const data = concepts[concept];
  const reduceMotion = useReducedMotion();

  return (
    <main className={`concept-page concept-${concept}`} style={{ "--concept-accent": data.accent, "--concept-accent-soft": data.accentSoft, "--concept-bg": data.background, "--concept-muted": data.muted, "--concept-panel": data.panel, "--concept-border": data.border } as React.CSSProperties}>
      <style>{`
        .concept-page{min-height:100vh;background:var(--concept-bg);color:var(--concept-text,#f7f7f2);overflow:hidden;font-family:Arial,Helvetica,sans-serif;position:relative;isolation:isolate}
        .concept-commerce{--concept-text:#25241f}.concept-studio{--concept-text:#f4f2ff}
        .concept-page *{box-sizing:border-box}.concept-page a{color:inherit;text-decoration:none}
        .concept-shell{width:min(1240px,calc(100% - 64px));margin:auto}
        .concept-nav{height:86px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--concept-border);position:relative;z-index:5}
        .concept-brand{display:flex;align-items:center;gap:12px;font-size:13px;font-weight:800;letter-spacing:.04em}
        .concept-brand-mark{width:34px;height:34px;border:1px solid var(--concept-accent);display:grid;place-items:center;color:var(--concept-accent);font-size:12px;transform:rotate(-8deg)}
        .concept-nav-links{display:flex;align-items:center;gap:28px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--concept-muted)}
        .concept-nav-cta{padding:12px 17px;border:1px solid var(--concept-border);border-radius:2px;color:var(--concept-text)!important}
        .concept-switcher{display:flex;gap:8px;align-items:center}
        .concept-switcher a{font-size:10px;letter-spacing:.08em;padding:8px 10px;border:1px solid var(--concept-border);color:var(--concept-muted);transition:.2s}
        .concept-switcher a[aria-current=page]{color:var(--concept-accent);border-color:var(--concept-accent)}
        .concept-hero{min-height:690px;display:grid;grid-template-columns:.92fr 1.08fr;align-items:center;gap:20px;padding:66px 0 82px;position:relative}
        .concept-copy{position:relative;z-index:2;max-width:620px}
        .concept-eyebrow{font-size:10px;letter-spacing:.2em;color:var(--concept-accent);font-weight:700;margin-bottom:30px}
        .concept-copy h1{font-size:clamp(52px,6.7vw,94px);line-height:.98;letter-spacing:-.075em;font-weight:600;margin:0;max-width:700px}
        .concept-copy h1 span{color:var(--concept-accent);font-family:Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.08em}
        .concept-copy p{font-size:15px;line-height:1.85;color:var(--concept-muted);max-width:440px;margin:28px 0 30px}
        .concept-actions{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
        .concept-primary{display:inline-flex;align-items:center;gap:20px;background:var(--concept-accent);color:#10110c!important;padding:16px 20px;font-size:12px;font-weight:800;transition:transform .2s,box-shadow .2s}
        .concept-primary:hover{transform:translateY(-3px);box-shadow:0 12px 35px var(--concept-accent-soft)}
        .concept-secondary{font-size:12px;color:var(--concept-muted)!important}
        .concept-note{margin-top:48px;display:flex;gap:20px;align-items:center;color:var(--concept-muted);font-size:9px;letter-spacing:.16em;text-transform:uppercase}
        .concept-note:before{content:"";width:38px;height:1px;background:var(--concept-accent)}
        .concept-visual{height:550px;position:relative;perspective:1100px;display:grid;place-items:center;min-width:0}
        .concept-workspace-stage,.concept-product-stage,.concept-architecture-stage{width:100%;height:100%;position:relative;transform-style:preserve-3d}
        .concept-stage-glow{position:absolute;width:72%;height:65%;left:15%;top:18%;background:radial-gradient(ellipse,var(--concept-accent-soft),transparent 70%);filter:blur(28px)}
        .concept-browser{position:absolute;width:78%;height:270px;border:1px solid rgba(255,255,255,.17);background:#101614;box-shadow:0 35px 80px rgba(0,0,0,.4);border-radius:9px;overflow:hidden;transform-style:preserve-3d}
        .browser-back{top:13%;left:15%;transform:rotateY(-17deg) rotateX(5deg) rotateZ(5deg) translateZ(-55px);opacity:.88}
        .browser-front{top:38%;left:3%;transform:rotateY(13deg) rotateX(4deg) rotateZ(-5deg) translateZ(45px)}
        .concept-browser-bar{height:29px;background:#1b231f;border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:5px;padding:0 10px}
        .concept-browser-bar i{width:5px;height:5px;border-radius:50%;background:#718078}.concept-browser-bar span{margin:auto;font-size:7px;color:#839087;letter-spacing:.05em}
        .concept-browser-content{height:calc(100% - 29px);padding:24px 25px;position:relative;overflow:hidden}
        .preview-kicker{font-size:7px;letter-spacing:.2em;color:#b7c0a7}.preview-heading{font-size:29px;line-height:.98;letter-spacing:-.06em;margin-top:13px;color:#f4f5e9}.preview-heading em{color:var(--concept-accent);font-family:Georgia,serif;font-weight:400}
        .preview-line{width:78px;height:1px;background:var(--concept-accent);margin:13px 0}
        .preview-pill{font-size:7px;display:inline-block;padding:8px 10px;background:var(--concept-accent);color:#10120e;font-weight:800;letter-spacing:.08em}
        .preview-car-shape{position:absolute;width:44%;height:54px;right:5%;bottom:20px;border:2px solid #687b70;border-radius:55% 60% 16% 18%;transform:skewX(-14deg);opacity:.7}
        .preview-car-shape:before,.preview-car-shape:after{content:"";position:absolute;width:23px;height:23px;border:2px solid #687b70;border-radius:50%;bottom:-12px;background:#101614}
        .preview-car-shape:before{left:16%}.preview-car-shape:after{right:16%}
        .preview-car-shape div{position:absolute;left:23%;top:4px;width:48%;height:22px;border:1px solid #687b70;border-radius:70% 70% 0 0}
        .preview-stat{position:absolute;right:22px;bottom:22px;display:flex;gap:9px;align-items:center;color:#a6b1a7}.preview-stat b{font-size:25px;color:var(--concept-accent)}.preview-stat span{font-size:6px;line-height:1.5;letter-spacing:.1em}
        .concept-floating-label{position:absolute;z-index:3;font-size:8px;letter-spacing:.14em;color:var(--concept-muted);border:1px solid var(--concept-border);background:var(--concept-panel);padding:10px 12px}
        .concept-floating-label b{color:var(--concept-accent);margin-left:8px}.label-a{right:2%;top:12%}.label-b{left:0;bottom:9%}
        .concept-orbit{position:absolute;border:1px solid var(--concept-border);border-radius:50%;pointer-events:none}.orbit-a{width:90%;height:42%;left:5%;top:30%;transform:rotate(-24deg)}.orbit-b{width:70%;height:30%;left:15%;top:37%;transform:rotate(32deg)}
        .concept-stage-stamp{position:absolute;right:3%;bottom:12%;display:flex;align-items:center;gap:9px;color:var(--concept-accent);transform:rotate(7deg)}.concept-stage-stamp span{font-size:30px;font-weight:900;letter-spacing:-.1em}.concept-stage-stamp small{font-size:6px;line-height:1.5;letter-spacing:.15em}
        .concept-section{padding:42px 0 112px;border-top:1px solid var(--concept-border)}
        .concept-section-head{display:flex;justify-content:space-between;align-items:end;gap:20px;margin-bottom:32px}
        .concept-section-head small{font-size:9px;letter-spacing:.18em;color:var(--concept-accent)}
        .concept-section-head h2{font-size:clamp(30px,4vw,54px);letter-spacing:-.06em;font-weight:500;margin:12px 0 0}
        .concept-project-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
        .concept-project{min-height:220px;border:1px solid var(--concept-border);background:var(--concept-panel);padding:26px;position:relative;overflow:hidden;transition:transform .3s,border-color .3s}
        .concept-project:hover{transform:translateY(-5px);border-color:var(--concept-accent)}
        .concept-project small{font-size:8px;letter-spacing:.18em;color:var(--concept-muted)}
        .concept-project h3{font-size:25px;letter-spacing:-.05em;font-weight:500;margin:54px 0 8px}
        .concept-project p{font-size:11px;color:var(--concept-muted);margin:0}
        .concept-project-mark{position:absolute;right:25px;top:22px;width:42px;height:42px;border:1px solid var(--concept-border);display:grid;place-items:center;color:var(--concept-accent);font-size:11px;transform:rotate(12deg)}
        .concept-bottom{padding:70px 0 80px;border-top:1px solid var(--concept-border);display:flex;justify-content:space-between;align-items:center;gap:24px}
        .concept-bottom h2{font-size:clamp(32px,5vw,62px);letter-spacing:-.065em;line-height:1.02;font-weight:500;margin:0;max-width:650px}
        .concept-bottom h2 span{color:var(--concept-accent);font-family:Georgia,serif;font-style:italic}
        .concept-footer{padding:22px 0 34px;border-top:1px solid var(--concept-border);display:flex;justify-content:space-between;color:var(--concept-muted);font-size:9px;letter-spacing:.12em}
        .concept-product-stage{background:radial-gradient(ellipse at 52% 55%,rgba(232,166,107,.23),transparent 60%)}
        .concept-product-orbit{position:absolute;border:1px solid rgba(74,55,38,.16);border-radius:50%;left:12%;top:18%;width:76%;height:62%;transform:rotate(-20deg)}
        .orbit-two{transform:rotate(35deg) scale(.78)}
        .concept-product-shadow{position:absolute;width:55%;height:14%;left:23%;bottom:15%;background:rgba(80,53,31,.2);filter:blur(25px);border-radius:50%}
        .concept-product-box{position:absolute;width:190px;height:220px;left:20%;top:24%;background:linear-gradient(145deg,#d8b18e,#a97a57);transform:rotateY(-25deg) rotateX(8deg) rotateZ(-7deg);box-shadow:24px 30px 50px rgba(70,46,27,.22);transform-style:preserve-3d}
        .concept-box-top{position:absolute;left:0;top:-20px;width:100%;height:22px;background:#e9c5a3;transform:skewY(-7deg);transform-origin:bottom}
        .concept-box-label{position:absolute;inset:36% 12%;border:1px solid rgba(255,255,255,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff8ee;letter-spacing:.18em}.concept-box-label span{font-size:22px;font-weight:800}.concept-box-label small{font-size:7px;margin-top:8px}
        .concept-product-bottle{position:absolute;right:17%;top:32%;width:105px;height:195px;border-radius:28px 28px 18px 18px;background:linear-gradient(90deg,#5d6958,#9ba68b 45%,#53634e);box-shadow:18px 22px 40px rgba(54,64,48,.2);transform:rotateY(19deg) rotateZ(7deg)}
        .concept-product-bottle:before{content:"";position:absolute;top:-26px;left:34px;width:38px;height:30px;background:#333e32;border-radius:6px 6px 2px 2px}
        .concept-product-bottle i{position:absolute;inset:45% 12px 22%;border:1px solid rgba(255,255,255,.4)}
        .concept-product-bottle b{position:absolute;top:53%;left:0;width:100%;text-align:center;color:#f4f1e8;font-size:10px;line-height:1.4;letter-spacing:.14em}
        .concept-product-chip{position:absolute;padding:10px 12px;border:1px solid rgba(75,54,35,.2);background:rgba(255,250,242,.75);font-size:8px;letter-spacing:.16em;color:#6e5b49}.chip-top{right:3%;top:14%}.chip-bottom{left:2%;bottom:13%}
        .concept-architecture-stage{background:radial-gradient(ellipse at 50% 54%,rgba(155,140,255,.18),transparent 63%)}
        .concept-arch-grid{position:absolute;inset:8%;background-image:linear-gradient(rgba(155,140,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(155,140,255,.12) 1px,transparent 1px);background-size:34px 34px;mask-image:radial-gradient(ellipse,black,transparent 72%)}
        .concept-arch-platform{position:absolute;left:18%;width:66%;height:20%;transform:skewY(-23deg) rotateX(58deg);border:1px solid rgba(199,190,255,.45)}
        .platform-back{top:35%;background:linear-gradient(135deg,#38375d,#22243e)}.platform-front{top:55%;background:linear-gradient(135deg,#252744,#161a30);box-shadow:0 35px 50px rgba(0,0,0,.28)}
        .concept-arch-wall{position:absolute;bottom:26%;height:48%;width:24%;background:linear-gradient(90deg,#6d659e,#343553);border:1px solid rgba(205,197,255,.35);transform:skewY(-25deg)}
        .wall-left{left:27%;clip-path:polygon(0 0,100% 15%,100% 100%,0 85%)}.wall-right{right:24%;height:38%;bottom:30%;background:linear-gradient(90deg,#2d3151,#6c6698);clip-path:polygon(0 12%,100% 0,100% 85%,0 100%)}
        .concept-arch-opening{position:absolute;left:43%;bottom:29%;height:31%;width:17%;border:8px solid #aaa0e9;border-bottom:0;background:linear-gradient(180deg,rgba(255,229,190,.4),rgba(155,140,255,.08));box-shadow:0 0 35px rgba(155,140,255,.18)}
        .concept-arch-sun{position:absolute;right:16%;top:18%;width:70px;height:70px;border-radius:50%;background:radial-gradient(circle,#fff1ce,#d5a9ff 70%,transparent);filter:blur(1px);box-shadow:0 0 65px rgba(213,169,255,.4)}
        .concept-arch-caption,.concept-arch-index{position:absolute;font-size:8px;letter-spacing:.18em;color:#b7b0e6}.concept-arch-caption{left:2%;top:14%}.concept-arch-index{right:2%;bottom:12%}
        @media(max-width:900px){.concept-hero{grid-template-columns:1fr;gap:0;padding:62px 0 48px}.concept-copy{max-width:720px}.concept-visual{height:480px;margin-top:20px}.concept-copy h1{font-size:clamp(52px,10vw,82px)}.concept-note{margin-top:30px}.concept-nav-links{gap:14px}}
        @media(max-width:600px){.concept-shell{width:calc(100% - 36px)}.concept-nav{height:72px}.concept-brand{font-size:11px}.concept-brand-mark{width:30px;height:30px}.concept-nav-links>a:not(.concept-nav-cta){display:none}.concept-switcher{gap:4px}.concept-switcher a{font-size:8px;padding:7px 6px}.concept-nav-cta{padding:10px 12px;font-size:9px}.concept-hero{padding:50px 0 34px;min-height:0}.concept-eyebrow{font-size:8px;letter-spacing:.15em;margin-bottom:22px}.concept-copy h1{font-size:clamp(46px,13vw,66px);line-height:1.01}.concept-copy p{font-size:13px;line-height:1.75;margin:20px 0 22px}.concept-primary{padding:14px 16px;font-size:11px}.concept-visual{height:330px;margin:18px -7px 0}.concept-browser{height:184px;width:84%;border-radius:6px}.browser-back{top:10%;left:13%}.browser-front{top:37%;left:2%}.concept-browser-bar{height:22px;padding:0 7px}.concept-browser-bar i{width:4px;height:4px}.concept-browser-bar span{font-size:5px}.concept-browser-content{padding:14px 14px}.preview-kicker{font-size:5px}.preview-heading{font-size:21px;margin-top:9px}.preview-line{margin:8px 0;width:50px}.preview-pill{font-size:5px;padding:6px 7px}.preview-car-shape{height:35px;bottom:12px}.preview-car-shape:before,.preview-car-shape:after{width:16px;height:16px;bottom:-9px}.preview-stat{right:12px;bottom:12px}.preview-stat b{font-size:18px}.preview-stat span{font-size:5px}.concept-floating-label{font-size:6px;padding:7px 8px}.label-a{right:0;top:6%}.label-b{left:0;bottom:3%}.concept-stage-stamp{right:1%;bottom:8%}.concept-stage-stamp span{font-size:22px}.concept-stage-stamp small{font-size:5px}.concept-product-box{width:130px;height:160px;left:17%;top:26%}.concept-product-bottle{width:76px;height:145px;right:12%;top:34%}.concept-product-bottle:before{left:25px;width:26px;height:22px;top:-19px}.concept-box-label span{font-size:16px}.concept-product-chip{font-size:6px;padding:8px}.concept-arch-wall{height:42%;bottom:27%}.concept-arch-opening{border-width:5px}.concept-arch-sun{width:48px;height:48px}.concept-arch-caption,.concept-arch-index{font-size:6px}.concept-section{padding:30px 0 70px}.concept-section-head{display:block}.concept-section-head h2{font-size:36px}.concept-project-grid{grid-template-columns:1fr;gap:12px}.concept-project{min-height:175px;padding:20px}.concept-project h3{font-size:22px;margin:42px 0 7px}.concept-bottom{padding:52px 0;display:block}.concept-bottom h2{font-size:42px}.concept-bottom .concept-primary{margin-top:24px}.concept-footer{font-size:7px;gap:10px;flex-wrap:wrap}.concept-note{font-size:7px;letter-spacing:.1em}}
        @media(prefers-reduced-motion:reduce){.concept-page *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
      `}</style>
      <div className="concept-shell">
        <header className="concept-nav">
          <Link href="/" className="concept-brand" aria-label="Aman Digital Solutions home">
            <span className="concept-brand-mark">A</span><span>{data.name}</span>
          </Link>
          <nav className="concept-nav-links" aria-label="Concept navigation">
            <Link href="#work">Selected work</Link>
            <Link href="#approach">Approach</Link>
            <Link href="/start-a-project" className="concept-nav-cta">Let’s talk ↗</Link>
          </nav>
        </header>
        <div className="concept-switcher" aria-label="Explore all three design concepts" style={{ justifyContent: "flex-end", paddingTop: 16 }}>
          <Link href="/concepts/signature" aria-current={concept === "signature" ? "page" : undefined}>01 / SIGNATURE</Link>
          <Link href="/concepts/commerce" aria-current={concept === "commerce" ? "page" : undefined}>02 / COMMERCE</Link>
          <Link href="/concepts/studio" aria-current={concept === "studio" ? "page" : undefined}>03 / STUDIO</Link>
        </div>
        <section className="concept-hero" id="main-content">
          <motion.div className="concept-copy" initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, ease: [.2, .7, .2, 1] }}>
            <div className="concept-eyebrow">{data.eyebrow}</div>
            <h1>{data.title}</h1>
            <p>{data.description}</p>
            <div className="concept-actions">
              <Link href="/start-a-project" className="concept-primary">{data.primary} <span aria-hidden="true">↗</span></Link>
              <Link href="#work" className="concept-secondary">Discover the work ↓</Link>
            </div>
            <div className="concept-note">Independent thinking. Purposeful digital craft.</div>
          </motion.div>
          <motion.div className="concept-visual" initial={reduceMotion ? false : { opacity: 0, scale: .96, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: .9, delay: .12 }}>
            <motion.div style={{ width: "100%", height: "100%" }} animate={reduceMotion ? undefined : { y: [0, -7, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}>
              <WorkspaceVisual theme={concept} />
            </motion.div>
          </motion.div>
        </section>
        <section className="concept-section" id="work">
          <div className="concept-section-head">
            <div><small>SELECTED WORK / CONCEPTS</small><h2>{concept === "signature" ? "Built for the real world." : concept === "commerce" ? "Objects with a point of view." : "Ideas made tangible."}</h2></div>
            <span style={{ color: "var(--concept-muted)", fontSize: 10, letterSpacing: ".12em" }}>{data.number} — 03</span>
          </div>
          <div className="concept-project-grid">
            {data.projects.map((project, index) => (
              <motion.article key={project.name} className="concept-project" initial={reduceMotion ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .25 }} transition={{ duration: .5, delay: index * .1 }}>
                <small>{project.label}</small><span className="concept-project-mark" style={{ borderColor: project.color, color: project.color }}>↗</span>
                <h3>{project.name}</h3><p>{project.type}</p>
              </motion.article>
            ))}
          </div>
        </section>
        <section className="concept-bottom" id="approach">
          <h2>Good work starts with<br /><span>a better conversation.</span></h2>
          <Link href="/start-a-project" className="concept-primary">Tell us what you’re building <span aria-hidden="true">↗</span></Link>
        </section>
        <footer className="concept-footer"><span>© {new Date().getFullYear()} {data.name}</span><span>DESIGN / ENGINEERING / DIGITAL</span><Link href="/">BACK TO ADS ↗</Link></footer>
      </div>
    </main>
  );
}
