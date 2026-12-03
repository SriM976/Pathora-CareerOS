import { useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  ApplicationStatus,
  JobApplicationItem,
  StudentProfile,
} from "../types/pathora";
import {
  getIndustryInsightsForTarget,
  SAMPLE_ROLE_ARCHETYPES,
  skillsMatch,
} from "../data/demoEngine";

interface InternshipsJobsViewProps {
  profile: StudentProfile;
  applications: JobApplicationItem[];
  onAddApplication: (app: Omit<JobApplicationItem, "id" | "updatedAt">) => void;
  onUpdateStatus: (id: string, status: ApplicationStatus) => void;
  onRemoveApplication: (id: string) => void;
}

const STATUS_OPTIONS: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Interview",
  "Closed",
];

export function InternshipsJobsView({
  profile,
  applications,
  onAddApplication,
  onUpdateStatus,
  onRemoveApplication,
}: InternshipsJobsViewProps) {
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>(
    "All"
  );
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Saved");
  const [deadlineOrDate, setDeadlineOrDate] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  const [notes, setNotes] = useState("");
  const [showInsightDetails, setShowInsightDetails] = useState(false);

  const insight = getIndustryInsightsForTarget(profile);

  const matchedRoles = SAMPLE_ROLE_ARCHETYPES.map((role) => {
    const matched = role.requiredSkills.filter((req) =>
      profile.skills.some((s) => skillsMatch(s, req))
    );
    const missing = role.requiredSkills.filter(
      (req) => !matched.includes(req)
    );
    const matchPercent = Math.round(
      (matched.length / role.requiredSkills.length) * 100
    );
    return { ...role, matched, missing, matchPercent };
  }).sort((a, b) => b.matchPercent - a.matchPercent);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !roleTitle.trim()) return;
    onAddApplication({
      company: company.trim(),
      roleTitle: roleTitle.trim(),
      status,
      deadlineOrDate: deadlineOrDate.trim() || "Not set",
      sourceNote: sourceNote.trim() || "Personal tracker",
      notes: notes.trim(),
    });
    setCompany("");
    setRoleTitle("");
    setStatus("Saved");
    setDeadlineOrDate("");
    setSourceNote("");
    setNotes("");
  };

  const visibleApps =
    statusFilter === "All"
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
          Internships & Jobs
        </h2>
        <p className="mt-1 text-sm text-[#B9A69B]">
          Match your skills against common early-career role profiles and track your real applications.
        </p>
      </div>

      {/* Honest Disclaimer */}
      <p className="flex items-start gap-2 text-xs text-[#B9A69B]">
        <Info className="h-3.5 w-3.5 text-[#FF965F] shrink-0 mt-0.5" />
        <span>
          <span className="text-[#FFF1E8] font-medium">
            Sample Role Archetypes:
          </span>{" "}
          Role profiles below compare your skills against common industry tracks—not invented job openings. Log real roles you apply to in the tracker below.
        </span>
      </p>

      {/* Section A: Skill-Matched Role Archetypes + Industry Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
            Role Profiles Matched to Your Skills
          </h3>

          <div className="space-y-3">
            {matchedRoles.map((role) => (
              <article
                key={role.id}
                className="ember-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#FFAA79]">
                    {role.track} · {role.hiringWindowNote}
                  </p>
                  <h4 className="font-display text-base font-semibold text-[#FFF1E8]">
                    {role.roleTitle}
                  </h4>
                  <p className="text-xs text-[#B9A69B] leading-relaxed">
                    {role.typicalResponsibilities}
                  </p>
                  <p className="text-xs text-[#E4D6CD]">
                    <span className="text-[#FFD0AE] font-medium">Matched:</span>{" "}
                    {role.matched.join(" · ") || "None yet"}{" "}
                    {role.missing.length > 0 && (
                      <>
                        · <span className="text-[#B9A69B]">To build:</span>{" "}
                        {role.missing.join(" · ")}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className="font-mono text-lg font-semibold text-[#FF965F] tabular-nums">
                    {role.matchPercent}% match
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleTitle(role.roleTitle);
                      setCompany("");
                      document
                        .getElementById("app-company-input")
                        ?.focus();
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE] hover:border-[#FF965F]/45 whitespace-nowrap"
                  >
                    Track Target Role
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="lg:col-span-4 ember-card rounded-xl p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#FFAA79]">
              Industry Insights
            </p>
            <h3 className="mt-0.5 font-display text-base font-semibold text-[#FFD0AE]">
              {insight.roleTitle}
            </h3>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#FFD0AE] mb-2">
              Commonly Requested Skills
            </h4>
            <ul className="space-y-1.5 list-disc list-inside text-xs text-[#E4D6CD]">
              {insight.commonlyRequested.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-[#3B302B]">
            <button
              type="button"
              onClick={() => setShowInsightDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FFD0AE] hover:text-[#FFF1E8]"
            >
              <span>
                {showInsightDetails
                  ? "Hide Reviewer Signals & Cadence"
                  : "View Reviewer Signals & Cadence"}
              </span>
              {showInsightDetails ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showInsightDetails && (
              <div className="mt-3 space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#FFD0AE] mb-1.5">
                    What Reviewers Look For
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-xs text-[#B9A69B]">
                    {insight.portfolioSignals.map((sig) => (
                      <li key={sig}>{sig}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2.5 border-t border-[#3B302B]">
                  <h4 className="text-xs font-semibold text-[#FFD0AE] mb-1">
                    Typical Hiring Cadence
                  </h4>
                  <p className="text-xs text-[#B9A69B] leading-relaxed">
                    {insight.hiringTimeline}
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Section B: Application Tracker */}
      <section className="ember-card rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#FFD0AE]">
              Application Tracker ({applications.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#B9A69B]">
              Log internships and roles you are saving or applying to—saved locally in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 ember-segment rounded-lg w-fit">
            {(["All", ...STATUS_OPTIONS] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap border ${
                  statusFilter === tab
                    ? "ember-tab-active"
                    : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 p-3.5 rounded-lg bg-[#171413] border border-[#3B302B]"
        >
          <input
            id="app-company-input"
            type="text"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company / Org name"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          />
          <input
            type="text"
            required
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="Role title"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            aria-label="Application status"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={deadlineOrDate}
            onChange={(e) => setDeadlineOrDate(e.target.value)}
            placeholder="Deadline / Applied date"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Next step / referral note"
            className="px-3 py-2 rounded-lg text-xs ember-input"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Entry</span>
          </button>
        </form>

        {visibleApps.length === 0 ? (
          <div className="p-8 text-center rounded-xl ember-well space-y-2">
            <Building2 className="h-7 w-7 text-[#FF743D] mx-auto" />
            <p className="text-sm font-medium text-[#FFF1E8]">
              {applications.length === 0
                ? "No applications tracked yet"
                : `No applications in "${statusFilter}"`}
            </p>
            <p className="text-xs text-[#B9A69B]">
              Add your first internship or job target above to connect it to your AI Career Agent weekly plan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#3B302B] text-xs text-[#B9A69B]">
                  <th className="py-2.5 pr-4 font-medium">Company</th>
                  <th className="py-2.5 pr-4 font-medium">Role</th>
                  <th className="py-2.5 pr-4 font-medium">Date / Deadline</th>
                  <th className="py-2.5 pr-4 font-medium">Notes</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B302B] text-xs">
                {visibleApps.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-[#29211E]/55 transition-colors"
                  >
                    <td className="py-3 pr-4 font-semibold text-[#FFF1E8]">
                      {app.company}
                    </td>
                    <td className="py-3 pr-4 text-[#E4D6CD]">
                      {app.roleTitle}
                    </td>
                    <td className="py-3 pr-4 text-[#B9A69B] tabular-nums">
                      {app.deadlineOrDate}
                    </td>
                    <td className="py-3 pr-4 text-[#B9A69B]">
                      {app.notes || "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={app.status}
                        onChange={(e) =>
                          onUpdateStatus(
                            app.id,
                            e.target.value as ApplicationStatus
                          )
                        }
                        aria-label={`Status for ${app.company}`}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-[#FFD0AE] ember-input"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveApplication(app.id)}
                        aria-label={`Remove ${app.company}`}
                        className="p-1.5 text-[#8D7A70] hover:text-[#FF743D] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
