import { Reveal } from "@/components/motion/Reveal";
import { WorkflowOrbit } from "@/features/landing/sections/WorkflowOrbit";
import { WorkflowTimeline } from "@/features/landing/sections/WorkflowTimeline";

export function WorkflowSection() {
  return (
    <section id="how-it-works" className="border-y border-line bg-sunken/70 py-16 sm:py-32">
      <div className="mx-auto max-w-[84rem] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-1 gap-8 rounded-2xl border border-line bg-surface p-5 shadow-float sm:gap-12 sm:rounded-3xl sm:p-12 lg:min-h-[640px] lg:grid-cols-[1fr_1.08fr] lg:gap-16 lg:p-16 xl:gap-20 xl:p-20">
            <div className="flex flex-col justify-center">
              <span className="inline-flex h-7 self-start items-center rounded-full bg-accent-soft px-3.5 text-xs font-medium text-accent-strong">
                How it works
              </span>
              <h2 className="font-heading mt-4 text-2xl leading-[1.08] font-semibold tracking-[-0.028em] text-balance text-ink sm:mt-5 sm:text-4xl lg:text-[3rem]">
                One pharmacy workflow. One connected platform.
              </h2>

              <WorkflowOrbit />
            </div>

            <div className="flex flex-col justify-center border-t border-line pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-16 xl:pl-20">
              <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-lg">
                From licensing your pharmacy to every daily barcode scan, every medication update
                flows through one shared stock ledger across web and mobile.
              </p>

              <WorkflowTimeline />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
