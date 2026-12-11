import React from 'react';
import { Stethoscope, FileCode2, ArrowRight, CheckCircle2, Search, MessageSquare, ShieldCheck, FileText, Activity, Clock, Hospital } from 'lucide-react';

interface LandingPageProps {
  onSelectRole: (role: 'CODER' | 'SUBMITTER') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onSelectRole }) => {
  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="border-b border-blue-100 bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-blue-500/20">
              M
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">MediCode</span>
              <span className="text-[10px] text-blue-600 block font-semibold uppercase tracking-wider">
                Clinical Coding & Doctor Collaboration
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="bg-gradient-to-b from-blue-50/60 via-white to-white py-14 sm:py-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full mb-6 border border-blue-200 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Next-Generation Medical Coding & Physician Query Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-tight sm:leading-tight mb-5">
              Accurate Medical Coding, Seamless <span className="text-blue-600">Doctor Clarification</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
              MediCode unites attending physicians and certified medical coders in a unified, compliant workspace. Review clinical reports, search ICD-10 codes, clarify ambiguities, and finalize documentation.
            </p>

            {/* Role Cards Section (2 Roles: Coder and Submitter) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto text-left">
              {/* Card 1: Medical Coder */}
              <div
                onClick={() => onSelectRole('CODER')}
                className="group relative bg-white hover:bg-blue-50/40 border-2 border-blue-200 hover:border-blue-500 rounded-2xl p-7 cursor-pointer transition shadow-lg shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-14 h-14 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition">
                      <FileCode2 className="w-7 h-7" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wide">
                      Coder Role
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-2">Medical Coder</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
                    Review assigned clinical reports, search ICD-10 codes online, highlight sentences to query doctors, and submit finalized coded accounts.
                  </p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-blue-100 text-xs font-bold text-blue-600 group-hover:text-blue-700">
                  <span>Enter Coder Portal (Sign In / Sign Up)</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition" />
                </div>
              </div>

              {/* Card 2: Report Submitter */}
              <div
                onClick={() => onSelectRole('SUBMITTER')}
                className="group relative bg-white hover:bg-blue-50/40 border-2 border-blue-200 hover:border-blue-500 rounded-2xl p-7 cursor-pointer transition shadow-lg shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-14 h-14 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition">
                      <Stethoscope className="w-7 h-7" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wide">
                      Doctor & Staff
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-2">Report Submitter</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
                    Create clinical notes with auto-generated unique report codes, upload hospital attachments, and respond to clarification queries from medical coders.
                  </p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-blue-100 text-xs font-bold text-blue-600 group-hover:text-blue-700">
                  <span>Enter Submitter Portal (Sign In / Sign Up)</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Platform Uses (Simple, Clear & Structured) */}
        <section className="py-16 px-4 sm:px-6 bg-slate-50 border-y border-blue-100">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-100/60 px-3 py-1 rounded-full border border-blue-200">
                Core Capabilities
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3 mb-2">
                What You Can Do With MediCode
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                A purpose-built medical coding workflow supporting every critical step from documentation to billing staging.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Feature 1 */}
              <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-200">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">1. Clinical Report Creation</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Generate unique report codes while drafting, enter clinical findings, or upload operative and discharge notes.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-200">
                  <Search className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">2. Online ICD-10 Search</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Search millions of ICD-10 codes live via internet lookup and local catalogue with strict relevance validation.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-200">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">3. Highlight & Query Doctor</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Select any sentence in the report text to instantly pop up an option to send a clarification query to the doctor.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="bg-white border border-blue-100 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-200">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">4. Auto-Submission & Sorting</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Assign codes, verify compliance, and submit. Status transitions to Submitted and moves to the bottom of the inbox.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Pictures / Previews of Clinical Reports */}
        <section className="py-16 px-4 sm:px-6 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                Real Clinical Documentation
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3 mb-2">
                Sample Clinical Reports Processed in MediCode
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Below are examples of clinical reports handled by submitters and coders across hospital departments.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Report Picture Card 1: Cardiology */}
              <div className="bg-white border-2 border-blue-100 rounded-2xl p-6 shadow-md hover:border-blue-300 transition flex flex-col justify-between">
                <div>
                  {/* Report Header Visual */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                        MH
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Metro Health Cardiology Institute</div>
                        <div className="text-[10px] text-slate-500 font-mono">Report ID: RPT-20261013-4819</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Discharge Summary
                    </span>
                  </div>

                  {/* Patient Info Bar */}
                  <div className="grid grid-cols-3 gap-2 bg-blue-50/60 p-2.5 rounded-lg mb-4 text-[11px] text-slate-700">
                    <div><span className="text-slate-400 font-medium">Patient:</span> Miller, James</div>
                    <div><span className="text-slate-400 font-medium">Age/Sex:</span> 64 M</div>
                    <div><span className="text-slate-400 font-medium">Attending:</span> Dr. Mitchell, MD</div>
                  </div>

                  {/* Report Body Excerpt */}
                  <div className="text-xs text-slate-700 space-y-2 leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100 mb-4 font-mono">
                    <p>
                      <strong>CHIEF COMPLAINT:</strong> Acute substernal crushing chest pressure radiating to left arm.
                    </p>
                    <p>
                      <strong>HPI & LABS:</strong> Troponin I elevated at 3.8 ng/mL. ECG revealed ST-segment elevation in leads V1-V4. Emergency coronary angiogram confirmed 95% proximal LAD stenosis.
                    </p>
                    <p>
                      <strong>FINAL DIAGNOSIS:</strong> Acute transmural myocardial infarction of anterior wall.
                    </p>
                  </div>
                </div>

                {/* Assigned ICD Tag */}
                <div className="pt-3 border-t border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Assigned Code:</span>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-blue-600 text-white">
                      I21.0
                    </span>
                    <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
                      Acute transmural MI of anterior wall
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
              </div>

              {/* Report Picture Card 2: Orthopedics Operative Note */}
              <div className="bg-white border-2 border-blue-100 rounded-2xl p-6 shadow-md hover:border-blue-300 transition flex flex-col justify-between">
                <div>
                  {/* Report Header Visual */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                        SJ
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">St. Jude Orthopedic Surgical Pavilion</div>
                        <div className="text-[10px] text-slate-500 font-mono">Report ID: RPT-20261013-6204</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      Operative Note
                    </span>
                  </div>

                  {/* Patient Info Bar */}
                  <div className="grid grid-cols-3 gap-2 bg-blue-50/60 p-2.5 rounded-lg mb-4 text-[11px] text-slate-700">
                    <div><span className="text-slate-400 font-medium">Patient:</span> Vance, Eleanor</div>
                    <div><span className="text-slate-400 font-medium">Age/Sex:</span> 72 F</div>
                    <div><span className="text-slate-400 font-medium">Surgeon:</span> Dr. Hayes, MD</div>
                  </div>

                  {/* Report Body Excerpt */}
                  <div className="text-xs text-slate-700 space-y-2 leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100 mb-4 font-mono">
                    <p>
                      <strong>PREOPERATIVE DIAGNOSIS:</strong> Displaced subcapital fracture of left femoral neck.
                    </p>
                    <p>
                      <strong>PROCEDURE:</strong> Left hip hemiarthroplasty with cemented bipolar prosthesis.
                    </p>
                    <p>
                      <strong>FINDINGS:</strong> Intraoperative fluoroscopy confirmed anatomic prosthesis alignment and optimal leg length restoration without complications.
                    </p>
                  </div>
                </div>

                {/* Assigned ICD Tag */}
                <div className="pt-3 border-t border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Assigned Code:</span>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-blue-600 text-white">
                      S72.0
                    </span>
                    <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
                      Fracture of neck of femur (Hip fracture)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
              </div>

              {/* Report Picture Card 3: Pulmonology & Respiratory */}
              <div className="bg-white border-2 border-blue-100 rounded-2xl p-6 shadow-md hover:border-blue-300 transition flex flex-col justify-between">
                <div>
                  {/* Report Header Visual */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                        CG
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">City General Emergency Medicine</div>
                        <div className="text-[10px] text-slate-500 font-mono">Report ID: RPT-20261013-1952</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      Emergency Evaluation
                    </span>
                  </div>

                  {/* Patient Info Bar */}
                  <div className="grid grid-cols-3 gap-2 bg-blue-50/60 p-2.5 rounded-lg mb-4 text-[11px] text-slate-700">
                    <div><span className="text-slate-400 font-medium">Patient:</span> Chen, Marcus</div>
                    <div><span className="text-slate-400 font-medium">Age/Sex:</span> 45 M</div>
                    <div><span className="text-slate-400 font-medium">Attending:</span> Dr. Patel, MD</div>
                  </div>

                  {/* Report Body Excerpt */}
                  <div className="text-xs text-slate-700 space-y-2 leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100 mb-4 font-mono">
                    <p>
                      <strong>CHIEF COMPLAINT:</strong> High fever (102.4F), productive cough with yellow sputum, tachypnea.
                    </p>
                    <p>
                      <strong>PHYSICAL EXAM & IMAGING:</strong> Decreased breath sounds at right lung base with crackles. Chest PA radiograph reveals dense right lower lobe alveolar consolidation.
                    </p>
                    <p>
                      <strong>CLINICAL IMPRESSION:</strong> Community-acquired acute bacterial pneumonia.
                    </p>
                  </div>
                </div>

                {/* Assigned ICD Tag */}
                <div className="pt-3 border-t border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Assigned Code:</span>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-blue-600 text-white">
                      J18.9
                    </span>
                    <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
                      Pneumonia, unspecified organism
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
              </div>

              {/* Report Picture Card 4: Endocrine Outpatient Consultation */}
              <div className="bg-white border-2 border-blue-100 rounded-2xl p-6 shadow-md hover:border-blue-300 transition flex flex-col justify-between">
                <div>
                  {/* Report Header Visual */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-blue-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                        RE
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">Regional Diabetes & Endocrinology Center</div>
                        <div className="text-[10px] text-slate-500 font-mono">Report ID: RPT-20261013-8831</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      Specialist Consultation
                    </span>
                  </div>

                  {/* Patient Info Bar */}
                  <div className="grid grid-cols-3 gap-2 bg-blue-50/60 p-2.5 rounded-lg mb-4 text-[11px] text-slate-700">
                    <div><span className="text-slate-400 font-medium">Patient:</span> Jenkins, Sarah</div>
                    <div><span className="text-slate-400 font-medium">Age/Sex:</span> 58 F</div>
                    <div><span className="text-slate-400 font-medium">Attending:</span> Dr. Reynolds, MD</div>
                  </div>

                  {/* Report Body Excerpt */}
                  <div className="text-xs text-slate-700 space-y-2 leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100 mb-4 font-mono">
                    <p>
                      <strong>REASON FOR VISIT:</strong> Follow-up management for Type 2 Diabetes Mellitus with peripheral neuropathy.
                    </p>
                    <p>
                      <strong>DIAGNOSTIC DATA:</strong> HbA1c at 9.4% (elevated). Serum creatinine 1.1 mg/dL, microalbumin/creatinine ratio within normal limits.
                    </p>
                    <p>
                      <strong>PLAN:</strong> Initiated metformin titration, dietary education, and podiatry referral for sensory loss.
                    </p>
                  </div>
                </div>

                {/* Assigned ICD Tag */}
                <div className="pt-3 border-t border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Assigned Code:</span>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-blue-600 text-white">
                      E11.9
                    </span>
                    <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
                      Type 2 diabetes mellitus without complications
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-blue-100 bg-white py-6 px-4 sm:px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">MediCode Platform</span>
            <span>&bull;</span>
            <span>Secure Medical Coding & Doctor Collaboration</span>
          </div>
          <div>
            White & Blue Modern Healthcare Edition &copy; 2026. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};
