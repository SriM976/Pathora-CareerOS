import { useEffect, useMemo, useState } from "react";
import { Bookmark, Briefcase, Calendar, Info, Search, X } from "lucide-react";
import { SAMPLE_OPPORTUNITIES, skillsMatch } from "../data/demoEngine";
import type {
  OpportunityCategory,
  OpportunityItem,
  StudentProfile,
} from "../types/pathora";

interface OpportunitiesViewProps {
  profile: StudentProfile;
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
}

export function OpportunitiesView({
  profile,
  bookmarkedIds,
  onToggleBookmark,
}: OpportunitiesViewProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<
    "All" | "Bookmarked" | OpportunityCategory
  >("All");
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "demo" | "verified-live"
  >("all");
  const [selectedOpportunity, setSelectedOpportunity] =
    useState<OpportunityItem | null>(null);

  useEffect(() => {
    if (!selectedOpportunity) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedOpportunity(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedOpportunity]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_OPPORTUNITIES.filter((item) => {
      if (sourceFilter !== "all" && item.sourceType !== sourceFilter) {
        return false;
      }
      if (category === "Bookmarked" && !bookmarkedIds.includes(item.id)) {
        return false;
      }
      if (
        category !== "All" &&
        category !== "Bookmarked" &&
        item.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.organizer.toLowerCase().includes(q) ||
        item.focusSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [search, category, sourceFilter, bookmarkedIds]);

  const countMatches = (opp: OpportunityItem) =>
    opp.focusSkills.filter((fs) =>
      profile.skills.some((ps) => skillsMatch(ps, fs))
    ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF1E8]">
            Opportunities
          </h2>
          <p className="mt-1 text-sm text-[#B9A69B]">
            Hackathons, ideathons, internships, and scholarships matched to your skills.
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-4 w-4 text-[#8D7A70] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by skill, title, or track..."
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm ember-input"
          />
        </div>
      </div>

      {/* Explicit Demo vs Verified Live Disclosure */}
      <p className="flex items-start gap-2 text-xs text-[#B9A69B]">
        <Info className="h-3.5 w-3.5 text-[#FF965F] shrink-0 mt-0.5" />
        <span>
          <span className="text-[#FFF1E8] font-medium">Sample Listings:</span>{" "}
          External live job-board feeds are not connected in this MVP; every listing below is a clearly labeled sample listing for demonstration purposes rather than a live external opening.
        </span>
      </p>

      {/* Category & Source Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 ember-segment rounded-xl w-fit">
          {(
            [
              "All",
              "Hackathon",
              "Ideathon",
              "Internship",
              "Scholarship",
              "Bookmarked",
            ] as const
          ).map((tab) => {
            const active = category === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCategory(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border ${
                  active
                    ? "ember-tab-active"
                    : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
                }`}
              >
                {tab === "Bookmarked"
                  ? `Bookmarked (${bookmarkedIds.length})`
                  : tab === "All"
                    ? "All Categories"
                    : `${tab}s`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 p-1 ember-segment rounded-xl w-fit">
          {(
            [
              { id: "all", label: "All Sources" },
              { id: "demo", label: "Sample Listings (6)" },
              { id: "verified-live", label: "Verified Live (0)" },
            ] as const
          ).map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => setSourceFilter(src.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border ${
                sourceFilter === src.id
                  ? "ember-tab-active"
                  : "border-transparent text-[#B9A69B] hover:text-[#FFF1E8]"
              }`}
            >
              {src.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ember-card rounded-xl p-8 text-center space-y-3">
          <Briefcase className="h-7 w-7 text-[#FF743D] mx-auto" />
          <h3 className="font-display text-lg font-semibold text-[#FFF1E8]">
            {sourceFilter === "verified-live"
              ? "No live external feed connected"
              : "No matching sample opportunities"}
          </h3>
          <p className="text-sm text-[#B9A69B] max-w-md mx-auto">
            {sourceFilter === "verified-live"
              ? "Verified live listings require an external partner API. Switch to Sample Listings or All Sources to explore sample hackathons, ideathons, internships, and scholarships."
              : "Try clearing your search filter or switching categories."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategory("All");
              setSourceFilter("all");
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary"
          >
            Show All Opportunities
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {filtered.map((item) => {
            const bookmarked = bookmarkedIds.includes(item.id);
            const matchedSkillCount = countMatches(item);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between ember-card rounded-xl p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-[#FFAA79]">
                      {item.category} · {item.mode} ·{" "}
                      {item.sourceType === "verified-live"
                        ? "Verified Live"
                        : "Sample Listing (Demo)"}
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={
                        bookmarked
                          ? `Remove bookmark for ${item.title}`
                          : `Bookmark ${item.title}`
                      }
                      className={`p-1.5 rounded-lg border transition-colors shrink-0 ${
                        bookmarked
                          ? "bg-[#FF743D]/15 text-[#FF965F] border-[#FF965F]/45"
                          : "bg-[#171413] text-[#B9A69B] border-[#3B302B] hover:text-[#FFF1E8]"
                      }`}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`}
                      />
                    </button>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-[#FFF1E8]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#B9A69B]">
                      {item.organizer}
                    </p>
                  </div>

                  <p className="text-sm text-[#E4D6CD] leading-relaxed">
                    {item.summary}
                  </p>

                  <div className="pt-2.5 border-t border-[#3B302B] space-y-1 text-xs">
                    <p className="text-[#B9A69B]">
                      <span className="text-[#FFD0AE] font-medium">
                        Skills:
                      </span>{" "}
                      {item.focusSkills.join(" · ")}
                    </p>
                    <p className="text-[#8D7A70] tabular-nums">
                      {matchedSkillCount} of {item.focusSkills.length} listed skills in your profile
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#3B302B] flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#FFD0AE] truncate">
                    <Calendar className="h-3.5 w-3.5 text-[#FF743D] shrink-0" />
                    <span className="truncate">{item.deadlineLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedOpportunity(item)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium ember-btn-secondary hover:border-[#FF965F]/45 text-[#FFD0AE] whitespace-nowrap shrink-0"
                  >
                    Prep Checklist
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-modal-title"
        >
          <div className="w-full max-w-lg ember-card rounded-xl border-[#56453E] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#FFAA79]">
                  {selectedOpportunity.category} · {selectedOpportunity.mode} ·{" "}
                  {selectedOpportunity.deadlineLabel} · Sample Listing (Demo)
                </p>
                <h3
                  id="opp-modal-title"
                  className="mt-1 font-display text-xl font-semibold text-[#FFF1E8]"
                >
                  {selectedOpportunity.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#B9A69B]">
                  {selectedOpportunity.organizer}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                aria-label="Close preparation modal"
                className="p-1.5 rounded-lg ember-btn-secondary text-[#B9A69B] hover:text-[#FFF1E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#E4D6CD] leading-relaxed">
              {selectedOpportunity.summary}
            </p>

            <p className="text-xs text-[#B9A69B]">
              <span className="text-[#FFD0AE] font-medium">Eligibility:</span>{" "}
              {selectedOpportunity.eligibility}
            </p>

            <div className="p-4 rounded-lg bg-[#171413] border border-[#3B302B] space-y-2">
              <p className="text-xs font-semibold text-[#FFD0AE]">
                How to Prepare
              </p>
              <ul className="space-y-2 list-disc list-inside text-xs text-[#FFF1E8]">
                {selectedOpportunity.prepChecklist.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => onToggleBookmark(selectedOpportunity.id)}
                className="px-4 py-2 rounded-lg text-xs font-medium ember-btn-secondary text-[#FFD0AE]"
              >
                {bookmarkedIds.includes(selectedOpportunity.id)
                  ? "Remove Bookmark"
                  : "Bookmark Opportunity"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold ember-btn-primary"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
