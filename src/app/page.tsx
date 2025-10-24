// src/app/page.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        // User is logged in, check if they have completed farm setup
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*, farms(*)')
          .eq('id', session.user.id)
          .single()
        
        if (!profile || !profile.farms) {
          router.push('/farm-setup')
        } else {
          router.push('/dashboard')
        }
      } else {
        // Not logged in, go to login
        router.push('/login')
      }
    }

    checkAuth()
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
        <p className="mt-2 text-gray-600">Loading Farm Compliance...</p>
      </div>
    </div>
  )
}