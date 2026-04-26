'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { Shield, Award, FileCheck } from 'lucide-react'

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Standards & Policies</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Our Commitments</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              At Bayscom Energy, we maintain the highest standards of safety, quality, and business integrity
            </p>
          </div>
        </div>
      </section>

      {/* CASHES Policy */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 md:p-12 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-start gap-6 mb-8">
              <div className="w-16 h-16 bg-[#8B1A1A]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Shield className="w-8 h-8 text-[#8B1A1A]" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">CASHES Policy</h2>
                <p className="text-gray-600">Community Affairs, Safety, Health, Environment & Security</p>
              </div>
            </div>

            <div className="space-y-6 text-gray-700 leading-relaxed">
              <p>
                The management of Bayscom Energy Ltd recognizes the nature of operations in oil and oil-related work,
                and the adverse consequences of failing to observe, check, and control the acts and conditions that
                could lead to incidents.
              </p>

              <p>
                We are strongly committed to sound CASHES-Q practices across every aspect of our business — to prevent
                injury and protect all employees and subcontractors from work hazards and occupational diseases. Our
                corporate policy, formally endorsed by the directors and signed by the Managing Director, states clearly:
              </p>

              <div className="bg-[#F08C2E]/5 border-l-4 border-[#F08C2E] p-6 rounded-r-xl my-8">
                <p className="text-lg font-semibold italic text-gray-900">
                  "Bayscom Energy Ltd employees are responsible for protecting the environment, health, safety, and
                  security of our workers, customers, contractors, and the communities in which we do business."
                </p>
              </div>

              <p className="font-semibold text-gray-900 text-lg">The policy is structured to:</p>
              <ul className="space-y-3 ml-6">
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Comply with and implement all health, safety, fire, and environmental laws and CASHES policies,
                    regardless of degree of enforcement.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>Integrate an incident-free safety culture into all operations.</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Build community, safety, fire, health, environment, and security protections into every aspect
                    of our work.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Instill in staff and subcontractors a high degree of personal hygiene at all times, and implement
                    work procedures free from health risks, with well-equipped first-aid backups.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Establish and maintain relevant standard engineering practices and risk-management techniques.
                  </span>
                </li>
              </ul>

              <p className="font-semibold text-gray-900 mt-8">
                We work on the principle that all injuries are preventable, and we actively promote — among everyone
                associated with our activities — the high standards of safety consciousness and discipline that this
                principle demands.
              </p>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  <strong>Signed:</strong> Mohammed Raji, Managing Director / CEO — 09/10/2020
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QA/QC Policy */}
      <section className="py-24 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gray-50 p-8 md:p-12 rounded-2xl border border-gray-200">
            <div className="flex items-start gap-6 mb-8">
              <div className="w-16 h-16 bg-[#F08C2E]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Award className="w-8 h-8 text-[#F08C2E]" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">QA / QC Policy</h2>
                <p className="text-gray-600">Quality Assurance & Quality Control</p>
              </div>
            </div>

            <div className="space-y-6 text-gray-700 leading-relaxed">
              <p>
                In drafting our QA/QC policy, Bayscom Energy recognizes that effective quality systems are essential
                in today's competitive marketplace. We are fully committed to providing quality industrial, commercial,
                and institutional services that comply with internationally accepted standards — with our clients' quality
                requirements as a top priority.
              </p>

              <p>
                Implementation and administration of these quality controls is a responsibility shared across the company,
                from top management to service-center heads and supervisors. Every employee has the responsibility — and
                the organizational freedom — to:
              </p>

              <ol className="space-y-3 ml-6 list-decimal">
                <li>Initiate action to prevent the occurrence of work or service nonconformity.</li>
                <li>Identify and record any quality problems.</li>
                <li>Initiate, recommend, or provide solutions through designated channels.</li>
                <li>Verify the implementation of solutions.</li>
                <li>
                  Control further processing, delivery, or installation of non-conforming work until the deficiency
                  has been corrected.
                </li>
              </ol>

              <p>
                Management identifies in-house requirements, provides adequate resources and trained personnel, and
                reviews QA/QC policies at appropriate intervals to ensure continuing suitability and effectiveness.
                These reviews include internal audit results and overall conformance assessments. Any policy changes
                are updated and replaced promptly.
              </p>

              <div className="bg-white border-l-4 border-[#8B1A1A] p-6 rounded-r-xl my-8">
                <p className="text-lg font-semibold text-gray-900 mb-4">Our Quality Objective:</p>
                <p className="italic">
                  Every product and service is "fit for the purpose" for which it is required. Our vision in every
                  operation is to <strong>get it right the first time, and every time.</strong>
                </p>
              </div>

              <p className="font-semibold text-gray-900">To achieve this, we recognize that:</p>
              <ul className="space-y-3 ml-6">
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Professionalism is the key to quality — which is why we employ only qualified, experienced personnel.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>Efficient quality management reduces cost in production and service.</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>Quality improvement is a continuous process.</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-[#F08C2E] rounded-full mt-2 flex-shrink-0" />
                  <span>
                    Before accepting any contract, we establish that we have the necessary financial, technical, and
                    managerial resources to deliver against its requirements.
                  </span>
                </li>
              </ul>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  <strong>Signed:</strong> Mohammed Raji, Managing Director / CEO — 09/10/2020
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statement of Business Integrity */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 md:p-12 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-start gap-6 mb-8">
              <div className="w-16 h-16 bg-[#8B1A1A]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <FileCheck className="w-8 h-8 text-[#8B1A1A]" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Statement of Business Integrity</h2>
                <p className="text-gray-600">Our Non-Negotiable Standards</p>
              </div>
            </div>

            <div className="space-y-6 text-gray-700 leading-relaxed">
              <p>
                The culture and principle of Bayscom Energy is centered on integrity and trust — between the company,
                our staff, and our stakeholders in the global oil and gas industry. This statement of integrity represents
                our non-negotiable standards.
              </p>

              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Dealing with Stakeholders</h3>
                  <p>
                    Bayscom Energy lives by the saying that <em>"there is morality in business"</em>, and all of our
                    employees are expected to abide by this principle without exception. Every action is judged not only
                    on its legality but also on whether it is ethical and fair. We honor our contractual obligations,
                    treat our employees fairly, and abide by all laws against discrimination of customers and employees.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Refusal to Engage in Corruption</h3>
                  <p>
                    Bayscom employees will not accept, offer, or give anything of value that could compromise an employee's
                    judgment, inappropriately influence others, or reflect negatively on the company. We win business on
                    the strength and quality of our service offerings. We do not give gifts or other things of value to
                    public officials in order to obtain a business advantage, and we do not permit others to do so on our
                    behalf.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Conflicts of Interest</h3>
                  <p>
                    Integrity dictates that all employees avoid anything that presents an actual or potential conflict of
                    interest — for example, when an employee is in a position to influence a Bayscom decision that could
                    result in personal gain for themselves, a relative, or a close acquaintance.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    Confidentiality, Use of Assets, and Insider Trading
                  </h3>
                  <p>
                    Bayscom employees work professionally and in good faith to advance the company's business interests.
                    They are responsible for ensuring that group assets are not misused or wasted, including proprietary
                    business information and other intangible property. All employees have a duty to protect confidential
                    information about Bayscom, its clients, suppliers, and employees — even after they leave the company.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Financial Statement Integrity and Records</h3>
                  <p>
                    Bayscom Energy strives to earn the trust and confidence of its shareholders, regulators, and the public,
                    and is committed to providing them with accurate, transparent, and timely information. Bayscom and its
                    employees are required to keep accurate and proper books and accounting records that give a true and
                    fair view of the company's financial position, results of operations, transactions, assets, and
                    liabilities.
                  </p>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Employee Responsibilities and Reporting of Violations</h3>
                  <p>
                    Bayscom employees understand their responsibility to accept and abide by this statement, and the
                    consequences attached to any violation. They are also responsible for promptly reporting any violations
                    and escalating concerns or observations as soon as they arise.
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  <strong>Signed:</strong> Mohammed Raji, Managing Director / CEO — 09/10/2020
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  )
}
