import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BloodBankContainer from '@/components/blood-bank/BloodBankContainer'
import { siteConfig } from '@/config/site'

export const metadata: Metadata = {
  title: 'Donate Blood in Ranchi | Voluntary Blood Donor Registry | Clinica Cure',
  description:
    'Become a lifesaver. Register as a voluntary blood donor, check live blood stock availability, and learn donation eligibility at Clinica Cure Hospital Bariatu, Ranchi.',
}

export default function BloodDonationPage() {
  if (!siteConfig.features.bloodBank) {
    notFound()
  }
  return <BloodBankContainer />
}
