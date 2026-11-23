"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CONSOLE_URL } from "@/lib/home/content";
import { ArrowRightIcon, BoltIcon, CheckIcon, EASE_OUT, PillButton, Reveal, useHomeCopy } from "./core";

/**
 * AI agents for station owners: copy on the left, a sample conversation on the right.
 * The conversation is illustrative (labelled as such) and only names tools the backend registers.
 */
export function AgentsBand() {
  const c = useHomeCopy().agents;
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const scenario = c.scenarios[active];
  const step = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: EASE_OUT, delay: reduce ? 0 : delay },
  });

  return (
    <section id="ai-agents" className="px-4 py-16 lg:py-24">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm text-hm-body">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-hm-mint text-hm-deep">
                <BoltIcon className="h-3.5 w-3.5" />
              </span>
              {c.eyebrow}
            </p>
            <h2 className="t-lg mt-4 text-balance text-hm-ink">{c.title}</h2>
            <p className="t-body-lg mt-5 max-w-xl text-hm-body">{c.body}</p>
          </Reveal>

          <Reveal delay={0.08} y={30}>
            <ul className="mt-8 divide-y divide-hm-ink/10 border-y border-hm-ink/10">
              {c.points.map((point, index) => (
                <li key={point.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-3 py-4">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-hm-mint text-[12px] font-bold text-hm-deep">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[16px] font-semibold text-hm-ink">{point.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-hm-body">{point.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.14} y={24} className="mt-8">
            <PillButton href={`${CONSOLE_URL}/owner/agents`} external label={c.cta} icon={<ArrowRightIcon />} tone="dark" />
            <p className="mt-3 text-sm text-hm-body">{c.ctaNote}</p>
          </Reveal>
        </div>

        <Reveal className="lg:col-span-7" y={50}>
          <div className="frame-tr relative overflow-hidden bg-hm-ink p-4 sm:p-6 md:p-8">
            <div className="pointer-events-none absolute -right-32 -top-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.2),transparent_65%)]" />

            <div className="relative overflow-hidden rounded-[20px] bg-white text-hm-ink shadow-[0_24px_48px_-24px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between gap-3 border-b border-hm-ink/10 px-4 py-3 sm:px-6">
                <span className="truncate font-mono text-[12.5px] text-hm-body">{c.windowTitle}</span>
                <span className="shrink-0 rounded-full bg-hm-mint px-2.5 py-0.5 text-[11.5px] font-semibold text-hm-deep">
                  {c.readOnly}
                </span>
              </div>

              <div aria-live="polite" className="min-h-[400px] px-4 py-5 sm:min-h-[380px] sm:px-6">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={active}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.2 }}
                  >
                    <motion.div {...step(0)} className="flex justify-end">
                      <p className="max-w-[88%] rounded-2xl rounded-br-md bg-hm-mint px-4 py-3 text-[15px] leading-relaxed">
                        {scenario.question}
                      </p>
                    </motion.div>

                    <motion.div {...step(0.25)} className="mt-5">
                      <p className="text-[12px] text-hm-body">{c.toolsLabel}</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {scenario.tools.map((tool) => (
                          <li
                            key={tool}
                            className="inline-flex items-center gap-1.5 rounded-full border border-hm-ink/10 bg-hm-paper px-3 py-1 font-mono text-[12px] text-hm-ink"
                          >
                            <CheckIcon className="h-3.5 w-3.5 text-hm-deep" />
                            {tool}
                          </li>
                        ))}
                      </ul>
                    </motion.div>

                    <motion.div {...step(0.5)} className="mt-5">
                      <p className="text-[15px] leading-relaxed">{scenario.answer}</p>
                      <ul className="mt-3 divide-y divide-hm-ink/10 rounded-xl bg-hm-paper">
                        {scenario.items.map((item) => (
                          <li key={item} className="px-4 py-2.5 text-[14px] text-hm-ink">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <p className="border-t border-hm-ink/10 px-4 py-3 text-[12px] leading-relaxed text-hm-body sm:px-6">
                {c.demoNote}
              </p>
            </div>

            <div className="relative mt-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm text-white/70">{c.scenariosLabel}</span>
              {c.scenarios.map((item, index) => (
                <button
                  key={item.chip}
                  type="button"
                  aria-pressed={index === active}
                  onClick={() => setActive(index)}
                  className={
                    "min-h-11 rounded-full px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 " +
                    (index === active ? "bg-white text-hm-ink" : "bg-white/10 text-white hover:bg-white/20")
                  }
                >
                  {item.chip}
                </button>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
