'use client'

import { useState } from 'react'
import { PublicNav } from '@/components/layout/PublicNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import Image from 'next/image'
import { Building2, X } from 'lucide-react'

export default function FacilitiesPage() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  const facilityCategories = [
    {
      title: 'Office Exterior',
      description: 'Modern corporate headquarters in Abuja',
      images: [
        { src: '/office-exterior-1.png', alt: 'Office Building Front View' },
        { src: '/office-exterior-2.png', alt: 'Office Building Courtyard' }
      ]
    },
    {
      title: 'Reception Areas',
      description: 'Professional reception and visitor waiting areas',
      images: [
        { src: '/reception-area-1.png', alt: 'Main Reception Desk' },
        { src: '/reception-area-2.png', alt: 'Reception and Visitors Waiting Area' },
        { src: '/visitor-lounge-1.png', alt: 'Visitor Lounge' },
        { src: '/visitor-lounge-2.png', alt: 'Visitors Waiting Area' }
      ]
    },
    {
      title: 'Workstations',
      description: 'Modern open office spaces for collaborative work',
      images: [
        { src: '/workstation-1.png', alt: 'Open Office Workspace' },
        { src: '/workstation-2.png', alt: 'Work Stations' }
      ]
    },
    {
      title: 'Boardrooms',
      description: 'State-of-the-art conference facilities',
      images: [
        { src: '/boardroom-1.png', alt: 'Conference Room' },
        { src: '/boardroom-2.png', alt: 'Boardroom' }
      ]
    },
    {
      title: 'Private Offices',
      description: 'Executive and private office spaces',
      images: [
        { src: '/private-office-1.png', alt: 'Executive Office' },
        { src: '/private-office-2.png', alt: 'Private Office' },
        { src: '/private-office-3.png', alt: 'Office Space' }
      ]
    },
    {
      title: 'LPG Plant',
      description: 'International-standard LPG operations facility',
      images: [
        { src: '/lpg-plant.png', alt: 'LPG Plant Equipment' }
      ]
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#8B1A1A] via-[#6b1414] to-[#4a0e0e] text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-sm font-semibold text-[#F08C2E] uppercase tracking-wide mb-2">Built for Scale</div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6">Our Facilities</h1>
            <p className="text-xl text-white/90 max-w-3xl mx-auto">
              Modern, professional facilities designed to support our operations and serve our customers
            </p>
          </div>
        </div>
      </section>

      {/* Introduction */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Building2 className="w-16 h-16 text-[#F08C2E] mx-auto mb-6" />
          <p className="text-lg text-gray-700 leading-relaxed">
            With years of experience, Bayscom Energy takes pride in the bulk sales and distribution of petroleum
            products across the country. Our facilities — from corporate office to retail outlets, peddler trucks,
            haulage fleet, and storage — are designed to keep our operations efficient and our customers well served.
          </p>
        </div>
      </section>

      {/* Facility Categories */}
      {facilityCategories.map((category, categoryIndex) => (
        <section
          key={categoryIndex}
          className={`py-16 ${categoryIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-[#8B1A1A] mb-4">{category.title}</h2>
              <p className="text-lg text-gray-600">{category.description}</p>
            </div>

            <div className={`grid gap-6 ${
              category.images.length === 1
                ? 'max-w-2xl mx-auto'
                : category.images.length === 2
                ? 'md:grid-cols-2 max-w-5xl mx-auto'
                : category.images.length === 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}>
              {category.images.map((image, imageIndex) => (
                <div
                  key={imageIndex}
                  className="group relative overflow-hidden rounded-2xl border border-gray-200 hover:border-[#F08C2E]/50 hover:shadow-xl transition-all duration-300 cursor-pointer bg-white"
                  onClick={() => setSelectedImage(image.src)}
                >
                  <div className="aspect-video relative overflow-hidden">
                    <Image
                      src={image.src}
                      alt={image.alt}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end">
                      <p className="text-white font-semibold p-4 text-sm">{image.alt}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* Lightbox Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-[#F08C2E] transition-colors"
            onClick={() => setSelectedImage(null)}
          >
            <X className="w-8 h-8" />
          </button>
          <div className="relative max-w-6xl max-h-[90vh] w-full h-full">
            <Image
              src={selectedImage}
              alt="Facility Image"
              fill
              className="object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  )
}
