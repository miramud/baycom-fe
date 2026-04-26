import Image from 'next/image'
import Link from 'next/link'
import { Building2, Phone, Mail } from 'lucide-react'

export function PublicFooter() {
  return (
    <footer className="bg-gray-900 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-12 mb-12">
          {/* Column 1 - Brand */}
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center overflow-hidden">
                <Image
                  src="/bayscom-logo.jpg"
                  alt="Bayscom Energy"
                  width={48}
                  height={48}
                  className="object-cover w-full h-full"
                />
              </div>
              <div>
                <div className="font-bold text-lg">Bayscom Energy</div>
                <div className="text-xs text-gray-400">RC: 105300</div>
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-4">
              Excellence. Quality. Trust.
            </p>
            <p className="text-sm text-gray-400">
              Indigenous Nigerian Oil & Gas Company serving the nation since 2012.
            </p>
          </div>

          {/* Column 2 - Quick Links */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/about" className="hover:text-[#F08C2E] transition-colors">About Us</Link></li>
              <li><Link href="/operations" className="hover:text-[#F08C2E] transition-colors">Operations</Link></li>
              <li><Link href="/stations" className="hover:text-[#F08C2E] transition-colors">Stations</Link></li>
              <li><Link href="/facilities" className="hover:text-[#F08C2E] transition-colors">Facilities</Link></li>
              <li><Link href="/team" className="hover:text-[#F08C2E] transition-colors">Team</Link></li>
              <li><Link href="/policies" className="hover:text-[#F08C2E] transition-colors">Policies</Link></li>
              <li><Link href="/contact" className="hover:text-[#F08C2E] transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Column 3 - Contact */}
          <div>
            <h4 className="font-semibold text-lg mb-4">Contact Us</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-start gap-2">
                <Building2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>No. 45, T.O.S. Benson Crescent, Utako District, Abuja</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 flex-shrink-0" />
                <span>+234 803 786 7867</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <span>info@bayscomenergy.com</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-400">
            <div>
              © {new Date().getFullYear()} Bayscom Energy Ltd. All rights reserved.
            </div>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="#" className="hover:text-[#F08C2E] transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-[#F08C2E] transition-colors">Terms of Use</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
