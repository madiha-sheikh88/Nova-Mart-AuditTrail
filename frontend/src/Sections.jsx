/* Sections copied from your reference file */
import { useEffect, useState } from "react"; // React hooks

export default function Sections() {
  const [activeAccordion, setActiveAccordion] = useState(0); // which accordion is open
  // Scroll reveal animation
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll(".reveal").forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  const features = [
    {
      number: "01",
      title: "Organization & Branches",
      description:
        "Manage departments and multiple branches under one centralized organizational structure.",
    },
    {
      number: "02",
      title: "Audit Planning",
      description:
        "Create audit plans, define objectives, schedule audits and establish clear responsibilities.",
    },
    {
      number: "03",
      title: "Auditor Assignment",
      description:
        "Assign auditors and coordinate responsibilities across teams and locations.",
    },
    {
      number: "04",
      title: "Evidence Management",
      description:
        "Collect, organize and review supporting documents with a traceable record.",
    },
    {
      number: "05",
      title: "Findings & Risk",
      description:
        "Record findings, evaluate risk levels and identify areas requiring attention.",
    },
    {
      number: "06",
      title: "Corrective Actions",
      description:
        "Assign actions, monitor progress and verify that identified issues are resolved.",
    },
  ];

  const workflow = [
    {
      number: "01",
      title: "Plan",
      description:
        "Set audit objectives, define scope, schedules and branch coverage.",
    },
    {
      number: "02",
      title: "Conduct",
      description:
        "Assign auditors, collect evidence and document observations.",
    },
    {
      number: "03",
      title: "Evaluate",
      description:
        "Review findings, assess risk and agree on corrective actions.",
    },
    {
      number: "04",
      title: "Verify",
      description:
        "Track action owners, confirm completion and retain the audit trail.",
    },
  ];

  const roles = [
    {
      number: "01 / OVERSIGHT",
      title: "Administrator",
      description:
        "Manage organization structure, users, audit plans, assignments, approvals and overall reporting.",
    },
    {
      number: "02 / EXECUTION",
      title: "Auditor",
      description:
        "View assigned audits, collect evidence, document findings, assess risks and submit reports.",
    },
    {
      number: "03 / RESPONSE",
      title: "Branch Manager",
      description:
        "Respond to findings, upload requested documents and update corrective action progress.",
    },
  ];

  const accordionItems = [
    {
      title: "Organization & Branch Management",
      description:
        "Set up your organization, departments and branches in one hierarchy. Keep branch-level activity connected to a central view so administrators can understand audit coverage and progress across the organization.",
    },
    {
      title: "Audit Planning & Scheduling",
      description:
        "Create internal audit plans, define objectives and scope, select branches or departments, set target dates and assign responsible auditors. A clear schedule helps teams prepare and stay aligned.",
    },
    {
      title: "Evidence, Inspection & Findings",
      description:
        "Record observations and findings during an audit, attach supporting evidence and maintain context around each issue. Reviewers can follow the documentation behind an audit result.",
    },
    {
      title: "Risk Assessment & Reporting",
      description:
        "Evaluate findings by risk level, highlight issues that need attention and prepare reports that help management understand audit outcomes and areas for improvement.",
    },
    {
      title: "Corrective Action & Verification",
      description:
        "Assign corrective actions to responsible owners, set due dates, monitor responses and record verification. Keep the finding connected to its action history so closure is supported by evidence.",
    },
  ];

  return (
    <div className="text-[var(--c3)]">
      {/* =====================================
          RUNNING TICKER
      ====================================== */}

      <section className="bg-[#ffce00] text-[#1c1c1c] overflow-hidden py-5">

        <div className="ticker-track">

          {[
            "One organization. Every branch.",
            "From audit plan to action.",
            "Evidence you can trace. Decisions you can trust.",
            "One organization. Every branch.",
            "From audit plan to action.",
            "Evidence you can trace. Decisions you can trust.",
          ].map((message, index) => (
            <span
              key={index}
              className="font-mono font-bold uppercase text-sm tracking-wider px-8 whitespace-nowrap"
            >
              {message} <span className="ml-8 text-xl">✳</span>
            </span>
          ))}

        </div>
      </section>

      {/* =====================================
          INTRODUCTION
      ====================================== */}

      <section className="bg-[var(--s3)] text-[var(--c3)] py-28">

        <div className="max-w-[1180px] mx-auto px-6 grid md:grid-cols-[.7fr_1.3fr] gap-14">

          <div className="reveal">
            <p className="font-mono text-xs text-[var(--c1)] uppercase tracking-widest">
              — A clearer way forward
            </p>

            <h2 className="text-5xl font-extrabold tracking-tighter mt-6 leading-tight">
              Good governance starts with visibility.
            </h2>
          </div>

          <div className="reveal">

            <p className="text-lg leading-9 opacity-70">
              AUDITTRAIL gives your organization a structured way to
              plan internal audits, coordinate branch activity,
              document evidence, assess risk and follow corrective
              actions through to completion.
            </p>

            <div className="border-t border-[var(--line)] mt-10 pt-6 flex justify-between font-mono text-[10px] opacity-70 uppercase">
              <span>Built for connected operations</span>
              <span>01 / The platform</span>
            </div>

          </div>
        </div>
      </section>

      {/* =====================================
          BRAND STATEMENT
      ====================================== */}

      <section className="relative bg-[#ffce00] text-[#1c1c1c] py-28 overflow-hidden">

        <span className="absolute text-[250px] font-serif opacity-15 top-16 left-10 leading-none">
          “
        </span>

        <div className="max-w-[960px] mx-auto px-6 relative z-10 reveal">

          <blockquote className="text-4xl md:text-6xl font-extrabold tracking-tighter leading-tight">
            “When every action has an owner, every finding has
            evidence, and every decision leaves a trail —
            confidence becomes part of the process.”
          </blockquote>

          <p className="font-mono text-xs uppercase tracking-widest mt-9">
            The AUDITTRAIL philosophy / Accountability by design
          </p>

        </div>
      </section>

      {/* =====================================
          FEATURES
      ====================================== */}

      <section id="platform" className="bg-[var(--s1)] py-28">

        <div className="max-w-[1180px] mx-auto px-6">

          <div className="reveal flex flex-col md:flex-row justify-between gap-8 mb-14">

            <div>
              <p className="font-mono text-xs text-[var(--c1)] tracking-widest uppercase">
                — One connected system
              </p>

              <h2 className="text-5xl md:text-6xl font-extrabold tracking-tighter mt-5 max-w-2xl">
                Everything your audit cycle needs.
              </h2>
            </div>

            <p className="opacity-70 text-sm leading-7 max-w-xs">
              Bring the moving parts of internal audit management
              together, from the first plan to verified corrective action.
            </p>

          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">

            {features.map((feature) => {
              

              return (
                <article
                  key={feature.number}
                  className="feature-card reveal min-h-[300px] rounded-[25px] border border-[var(--line)] bg-gradient-to-br from-[var(--card)] to-[var(--card)] p-7 relative"
                >

                  <div className="flex justify-between">
                    <span className="font-mono text-xs text-[var(--c1)]">
                      {feature.number} / SYSTEM
                    </span>

                    <span className="opacity-70">↗</span>
                  </div>

                  <div className="w-12 h-12 rounded-xl border border-[#ffce00]/50 text-[var(--c1)] flex items-center justify-center mt-9 mb-6">
                    {feature.number}
                  </div>

                  <h3 className="text-xl font-bold tracking-tight mb-3">
                    {feature.title}
                  </h3>

                  <p className="text-xs leading-7 opacity-70 max-w-xs">
                    {feature.description}
                  </p>

                </article>
              );
            })}

          </div>
        </div>
      </section>

      {/* =====================================
          WORKFLOW
      ====================================== */}

      <section id="workflow" className="bg-[var(--s2)] text-[var(--c3)] py-28">

        <div className="max-w-[1180px] mx-auto px-6">

          <div className="reveal flex flex-col md:flex-row justify-between gap-8 mb-14">

            <div>
              <p className="font-mono text-xs text-[var(--c1)] tracking-widest uppercase">
                — A practical workflow
              </p>

              <h2 className="text-5xl md:text-6xl font-extrabold tracking-tighter mt-5">
                From plan to proof of progress.
              </h2>
            </div>

            <p className="opacity-70 text-sm leading-7 max-w-xs">
              A consistent process helps teams know what happens next,
              who is responsible and what needs attention.
            </p>

          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">

            {workflow.map((step, index) => (
              <article
                key={step.number}
                className={`reveal rounded-2xl p-7 min-h-[230px] ${
                  index % 2 === 0
                    ? "bg-white"
                    : "bg-[#ffce00]"
                }`}
              >

                <span className="font-mono text-xs opacity-70">
                  STEP {step.number}
                </span>

                <h3 className="text-2xl font-extrabold mt-12 mb-3 tracking-tight">
                  {step.title}
                </h3>

                <p className="text-xs leading-7 opacity-70">
                  {step.description}
                </p>

              </article>
            ))}

          </div>
        </div>
      </section>

      {/* =====================================
          ROLES
      ====================================== */}

      <section id="roles" className="bg-[var(--s2)] py-28">

        <div className="max-w-[1180px] mx-auto px-6">

          <div className="reveal flex flex-col md:flex-row justify-between gap-8 mb-14">

            <div>
              <p className="font-mono text-xs text-[var(--c1)] tracking-widest uppercase">
                — Designed around your people
              </p>

              <h2 className="text-5xl md:text-6xl font-extrabold tracking-tighter mt-5 max-w-2xl">
                One platform. Clear responsibilities.
              </h2>
            </div>

            <p className="opacity-70 text-sm leading-7 max-w-xs">
              Give each role the information and tasks needed to
              move audits forward without losing the bigger picture.
            </p>

          </div>

          <div className="grid md:grid-cols-3 gap-4">

            {roles.map((role, index) => (
              <article
                key={role.number}
                className={`reveal rounded-[22px] p-8 min-h-[240px] ${
                  index === 1
                    ? "bg-[#ffce00] text-[#1c1c1c]"
                    : "bg-[#333333] text-white"
                }`}
              >

                <p className={`font-mono text-[10px] ${
                  index === 1 ? "text-[#554600]" : "text-[var(--c1)]"
                }`}>
                  {role.number}
                </p>

                <h3 className="text-3xl font-extrabold mt-14 mb-4 tracking-tight">
                  {role.title}
                </h3>

                <p className={`text-xs leading-7 ${
                  index === 1 ? "text-[#554600]" : "opacity-70"
                }`}>
                  {role.description}
                </p>

              </article>
            ))}

          </div>
        </div>
      </section>

      {/* =====================================
          ACCORDION
      ====================================== */}

      <section id="functions" className="bg-[var(--s3)] text-[var(--c3)] py-28">

        <div className="max-w-[1180px] mx-auto px-6">

          <div className="reveal flex flex-col md:flex-row justify-between gap-8 mb-14">

            <div>
              <p className="font-mono text-xs text-[var(--c1)] tracking-widest uppercase">
                — Explore the system
              </p>

              <h2 className="text-5xl md:text-6xl font-extrabold tracking-tighter mt-5 max-w-2xl">
                Five functions. One connected trail.
              </h2>
            </div>

            <p className="opacity-70 text-sm leading-7 max-w-xs">
              Open each area to see how the platform supports
              a structured internal audit process.
            </p>

          </div>

          <div className="grid gap-2">

            {accordionItems.map((item, index) => {

              const isOpen = activeAccordion === index;

              const backgrounds = [
                "bg-[#ffce00] text-[#1c1c1c]",
                "bg-[#242424] text-[var(--c3)]",
                "bg-[#bdbdbd] text-[#1c1c1c]",
                "bg-white text-[#1c1c1c]",
                "bg-[#d9c45d] text-[#1c1c1c]",
              ];

              return (
                <div
                  key={item.title}
                  className={`reveal pencil ${backgrounds[index]}`}
                >

                  <button
                    onClick={() =>
                      setActiveAccordion(isOpen ? -1 : index)
                    }
                    className="w-full flex items-center justify-between text-left px-6 py-6"
                    aria-expanded={isOpen}
                  >

                    <span className="flex items-center gap-6 font-extrabold text-lg md:text-xl tracking-tight">
                      <span className="font-mono text-xs opacity-60">
                        0{index + 1}
                      </span>

                      {item.title}
                    </span>

                    <span className="text-3xl font-light">
                      {isOpen ? "−" : "+"}
                    </span>

                  </button>

                  <div
                    className={`accordion-panel ${
                      isOpen ? "open" : ""
                    }`}
                  >
                    <div>
                      <p className="px-6 md:px-20 pb-7 text-sm leading-8 opacity-80 max-w-4xl">
                        {item.description}
                      </p>
                    </div>
                  </div>

                </div>
              );
            })}

          </div>
        </div>
      </section>

          </div>
  );
}
