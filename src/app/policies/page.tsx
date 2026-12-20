'use client'

import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { PublicPageHeader } from '@/components/layout/PublicPageHeader'
import { Award, FileCheck, Shield } from 'lucide-react'

const SECTIONS = [
  { id: 'cashes', icon: Shield, title: 'CASHES policy', sub: 'Community affairs, safety, health, environment and security' },
  { id: 'quality', icon: Award, title: 'QA / QC policy', sub: 'Quality assurance and quality control' },
  { id: 'integrity', icon: FileCheck, title: 'Statement of business integrity', sub: 'Our non negotiable standards' },
]

function Signed() {
  return (
    <p className="mt-10 border-t border-gray-200 pt-5 text-sm text-gray-500">
      Signed by <span className="font-medium text-gray-700">Mohammed Raji</span>, Managing Director and CEO, on 09/10/2020
    </p>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map(t => (
        <li key={t} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F08C2E]" /><span>{t}</span></li>
      ))}
    </ul>
  )
}

function Heading({ id }: { id: string }) {
  const s = SECTIONS.find(x => x.id === id)!
  const Icon = s.icon
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#8B1A1A]/5 text-[#8B1A1A]"><Icon className="h-6 w-6" /></span>
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">{s.title}</h2>
        <p className="text-sm text-gray-500">{s.sub}</p>
      </div>
    </div>
  )
}

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <PublicNav />
      <PublicPageHeader eyebrow="Policies" title="Our commitments"
        intro="The standards of safety, quality and business integrity every Bayscom employee works by." />

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[240px_1fr] lg:px-8">
        {/* Contents */}
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">On this page</p>
          <ul className="mt-3 space-y-1">
            {SECTIONS.map(s => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#8B1A1A]">{s.title}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-w-3xl space-y-20 leading-relaxed text-gray-700">
          {/* CASHES */}
          <article id="cashes" className="scroll-mt-28 space-y-6">
            <Heading id="cashes" />
            <p>
              The management of Bayscom Energy Ltd recognises the nature of operations in oil and oil related work,
              and the adverse consequences of failing to observe, check and control the acts and conditions that
              could lead to incidents.
            </p>
            <p>
              We are strongly committed to sound CASHES and quality practices across every aspect of our business, to
              prevent injury and protect all employees and subcontractors from work hazards and occupational diseases.
              Our corporate policy, formally endorsed by the directors and signed by the Managing Director, states clearly:
            </p>
            <blockquote className="rounded-r-xl border-l-4 border-[#F08C2E] bg-[#F08C2E]/5 p-6 text-lg font-semibold text-gray-900">
              &ldquo;Bayscom Energy Ltd employees are responsible for protecting the environment, health, safety and
              security of our workers, customers, contractors and the communities in which we do business.&rdquo;
            </blockquote>
            <p className="font-semibold text-gray-900">The policy is structured to:</p>
            <Bullets items={[
              'Comply with and implement all health, safety, fire and environmental laws and CASHES policies, regardless of degree of enforcement.',
              'Build an incident free safety culture into all operations.',
              'Build community, safety, fire, health, environment and security protections into every aspect of our work.',
              'Instil in staff and subcontractors a high degree of personal hygiene at all times, and implement work procedures free from health risks, with well equipped first aid backups.',
              'Establish and maintain relevant standard engineering practices and risk management techniques.',
            ]} />
            <p className="font-semibold text-gray-900">
              We work on the principle that all injuries are preventable, and we actively promote among everyone
              associated with our activities the high standards of safety consciousness and discipline that this
              principle demands.
            </p>
            <Signed />
          </article>

          {/* QA / QC */}
          <article id="quality" className="scroll-mt-28 space-y-6">
            <Heading id="quality" />
            <p>
              In drafting our QA/QC policy, Bayscom Energy recognises that effective quality systems are essential in
              today&apos;s competitive marketplace. We are fully committed to providing quality industrial, commercial
              and institutional services that comply with internationally accepted standards, with our clients&apos;
              quality requirements as a top priority.
            </p>
            <p>
              Implementing and administering these quality controls is a responsibility shared across the company,
              from top management to service centre heads and supervisors. Every employee has the responsibility, and
              the organisational freedom, to:
            </p>
            <ol className="ml-5 list-decimal space-y-3 marker:font-semibold marker:text-[#8B1A1A]">
              <li>Initiate action to prevent work or service nonconformity.</li>
              <li>Identify and record any quality problems.</li>
              <li>Initiate, recommend or provide solutions through designated channels.</li>
              <li>Verify that solutions are implemented.</li>
              <li>Control further processing, delivery or installation of nonconforming work until the deficiency has been corrected.</li>
            </ol>
            <p>
              Management identifies in house requirements, provides adequate resources and trained personnel, and
              reviews QA/QC policies at appropriate intervals to make sure they remain suitable and effective. These
              reviews include internal audit results and overall conformance assessments. Any policy changes are
              updated and replaced promptly.
            </p>
            <div className="rounded-r-xl border-l-4 border-[#8B1A1A] bg-gray-50 p-6">
              <p className="font-semibold text-gray-900">Our quality objective</p>
              <p className="mt-2">
                Every product and service is &ldquo;fit for the purpose&rdquo; for which it is required. Our vision in
                every operation is to <strong>get it right the first time, and every time.</strong>
              </p>
            </div>
            <p className="font-semibold text-gray-900">To achieve this, we recognise that:</p>
            <Bullets items={[
              'Professionalism is the key to quality, which is why we employ only qualified, experienced personnel.',
              'Efficient quality management reduces cost in production and service.',
              'Quality improvement is a continuous process.',
              'Before accepting any contract, we establish that we have the financial, technical and managerial resources to deliver against its requirements.',
            ]} />
            <Signed />
          </article>

          {/* Integrity */}
          <article id="integrity" className="scroll-mt-28 space-y-6">
            <Heading id="integrity" />
            <p>
              The culture and principle of Bayscom Energy is centred on integrity and trust between the company, our
              staff and our stakeholders in the global oil and gas industry. This statement of integrity sets out our
              non negotiable standards.
            </p>
            {[
              ['Dealing with stakeholders', <>Bayscom Energy lives by the saying that <em>&ldquo;there is morality in business&rdquo;</em>, and all of our employees are expected to abide by this principle without exception. Every action is judged not only on its legality but also on whether it is ethical and fair. We honour our contractual obligations, treat our employees fairly, and abide by all laws against discrimination of customers and employees.</>],
              ['Refusal to engage in corruption', 'Bayscom employees will not accept, offer or give anything of value that could compromise an employee\'s judgment, inappropriately influence others, or reflect negatively on the company. We win business on the strength and quality of our services. We do not give gifts or other things of value to public officials to obtain a business advantage, and we do not permit others to do so on our behalf.'],
              ['Conflicts of interest', 'Integrity dictates that all employees avoid anything that presents an actual or potential conflict of interest, for example when an employee is in a position to influence a Bayscom decision that could result in personal gain for themselves, a relative or a close acquaintance.'],
              ['Confidentiality, use of assets and insider trading', 'Bayscom employees work professionally and in good faith to advance the company\'s business interests. They are responsible for making sure group assets are not misused or wasted, including proprietary business information and other intangible property. All employees have a duty to protect confidential information about Bayscom, its clients, suppliers and employees, even after they leave the company.'],
              ['Financial statement integrity and records', 'Bayscom Energy strives to earn the trust and confidence of its shareholders, regulators and the public, and is committed to giving them accurate, transparent and timely information. Bayscom and its employees are required to keep accurate and proper books and accounting records that give a true and fair view of the company\'s financial position, results of operations, transactions, assets and liabilities.'],
              ['Employee responsibilities and reporting violations', 'Bayscom employees understand their responsibility to accept and abide by this statement, and the consequences of any violation. They are also responsible for promptly reporting any violation and raising concerns or observations as soon as they arise.'],
            ].map(([title, body]) => (
              <section key={title as string}>
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2">{body}</p>
              </section>
            ))}
            <Signed />
          </article>
        </div>
      </div>

      <PublicFooter />
    </div>
  )
}
