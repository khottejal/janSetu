import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminStitchLayout } from "./AdminStitchLayout";

const INITIAL_CATEGORIES = [
  "Potholes & Road Patching",
  "Drainage & Culverts",
  "Road Surface",
  "Streetlights",
];

export function AdminAddDepartmentPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [district, setDistrict] = useState("Sangli District");
  const [deptName, setDeptName] = useState("Public Works & Rural Roads");
  const [areaType, setAreaType] = useState<"Urban" | "Rural" | "Both">("Both");
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [headName, setHeadName] = useState("Rajesh Deshmukh");
  const [designation, setDesignation] = useState("Superintending Engineer / Dept Head");
  const [aisId, setAisId] = useState("MH-AIS-2016-0192");
  const [mobile, setMobile] = useState("+91 98230 11220");
  const [email, setEmail] = useState("rajesh.deshmukh@gov.in");
  const [otpSent, setOtpSent] = useState(false);

  const removeCategory = (cat: string) => {
    setCategories((prev) => prev.filter((item) => item !== cat));
  };

  return (
    <AdminStitchLayout
      activeKey="add-department"
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Departments", to: "/admin/departments" },
        { label: "Add New Department" },
      ]}
      headerSearch={{
        placeholder: "Search departments, offices...",
        value: search,
        onChange: setSearch,
        widthClass: "w-64",
      }}
    >
      {/* Centered Form Canvas */}
      <main className="flex-1 bg-surface py-6 sm:py-8 px-4 sm:px-6">
        <div className="max-w-[920px] mx-auto space-y-5">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="font-headline-md text-headline-md text-on-surface">
              Create Department &amp; Assign Department Head
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Set up a new department. Once verified, the Department Head adds all offices and
              Office Heads beneath it.
            </p>
          </div>

          {/* Card 1: 1. Department Details */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                1. Department Details
              </h2>
              <span className="font-label-mono text-label-mono text-on-surface-variant shrink-0">
                REQUIRED
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* State */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  State
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                >
                  <option>Maharashtra</option>
                  <option>Karnataka</option>
                  <option>Gujarat</option>
                </select>
              </div>

              {/* District / Scope */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  District / Scope
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                >
                  <option>Sangli District</option>
                  <option>Pune District</option>
                  <option>Kolhapur District</option>
                  <option>Statewide</option>
                </select>
              </div>

              {/* Department Name */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Department Name
                </label>
                <input
                  type="text"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              {/* Department Code */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-label-lg text-label-lg text-on-surface">
                    Department Code
                  </label>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    Auto-generated
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  value="DEPT_PWD_SAN"
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-label-mono text-label-mono text-on-surface focus:outline-none"
                />
              </div>

              {/* Default Area Type */}
              <div className="md:col-span-2">
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Default Area Type
                </label>
                <div className="inline-flex p-1 bg-surface-container-low border border-outline-variant rounded-lg">
                  {(["Urban", "Rural", "Both"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAreaType(option)}
                      className={`px-4 py-1.5 rounded-md font-label-lg text-label-lg transition-colors ${
                        areaType === option
                          ? "bg-primary-container text-on-primary shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: 2. Issue Categories Assigned to Department */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                2. Issue Categories Assigned to Department
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary font-label-md text-label-md shrink-0">
                {categories.length} selected
              </span>
            </div>

            {/* Multi-select Dropdown Trigger */}
            <div className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg flex items-center justify-between cursor-pointer hover:border-outline transition-colors">
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed/70 text-primary font-label-md text-label-md"
                  >
                    {cat}
                    <button
                      type="button"
                      onClick={() => removeCategory(cat)}
                      className="hover:text-on-primary-fixed focus:outline-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <span
                className="material-symbols-outlined text-on-surface-variant shrink-0 ml-2"
                style={{ fontSize: 20 }}
              >
                expand_more
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-2.5">
              Offices created under this department can only pick from these categories.
            </p>
          </section>

          {/* Card 3: 3. Department Head Details */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                3. Department Head Details
              </h2>
              <span className="font-label-mono text-label-mono text-on-surface-variant shrink-0">
                VERIFICATION REQUIRED
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Full Name */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={headName}
                  onChange={(e) => setHeadName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              {/* Designation */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Designation
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              {/* Government Employee / AIS ID */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Government Employee / AIS ID
                </label>
                <input
                  type="text"
                  value={aisId}
                  onChange={(e) => setAisId(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-label-mono text-label-mono text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              {/* Mobile Number */}
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              {/* Official Email */}
              <div className="md:col-span-2">
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Official Email
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                  />
                  <button
                    type="button"
                    onClick={() => setOtpSent(true)}
                    className={`px-4 py-2 rounded-lg font-label-lg text-label-lg text-on-primary transition-colors shrink-0 ${
                      otpSent
                        ? "bg-tertiary-container"
                        : "bg-primary-container hover:bg-primary"
                    }`}
                  >
                    {otpSent ? "OTP Sent ✓" : "Send OTP"}
                  </button>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1.5">
                  Must end in .gov.in or .nic.in
                </p>
              </div>
            </div>
          </section>

          {/* Subtle Ice-Blue Info Banner */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-primary-fixed/50 border border-primary-fixed-dim text-on-primary-fixed-variant">
            <span
              className="material-symbols-outlined text-primary-container shrink-0 mt-0.5"
              style={{ fontSize: 20, fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
            >
              auto_awesome
            </span>
            <p className="font-body-md text-body-md">
              <span className="font-label-lg text-label-lg">Autonomous triage enabled:</span>{" "}
              Agentic AI automatically manages issue flagging, social media escalations, and proof
              verification for this department.
            </p>
          </div>

          {/* Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 pb-8">
            <button
              type="button"
              onClick={() => navigate("/admin/departments")}
              className="px-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/departments")}
              className="px-5 py-2 bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg hover:bg-primary transition-colors shadow-sm"
            >
              Create Department &amp; Send Invite
            </button>
          </div>
        </div>
      </main>
    </AdminStitchLayout>
  );
}
