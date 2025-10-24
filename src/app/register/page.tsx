// src/app/register/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase } from '@/lib/supabase'
import { User } from '@supabase/supabase-js'

export default function RegisterPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user ?? null)
      setLoading(false)
      
      if (session?.user) {
        // Check if they have completed farm setup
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
      }
    }

    getSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null)
        
        if (event === 'SIGNED_IN' && session?.user) {
          // New signup - redirect to farm setup
          router.push('/farm-setup')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Redirecting...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Join Farm Compliance
          </h1>
          <p className="text-gray-600">
            Get started with managing your farm's compliance needs
          </p>
        </div>

        {/* Auth Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#16a34a',
                    brandAccent: '#15803d',
                  },
                },
              },
              className: {
                container: 'w-full',
                button: 'w-full px-4 py-2 rounded-md font-medium',
                input: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500',
              },
            }}
            providers={[]}
            redirectTo={typeof window !== 'undefined' ? `${window.location.origin}/farm-setup` : undefined}
            onlyThirdPartyProviders={false}
            magicLink={false}
            view="sign_up"
          />
          
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <button
                onClick={() => router.push('/login')}
                className="text-green-600 hover:text-green-500 font-medium"
              >
                Sign in here
              </button>
            </p>
          </div>
        </div>

        {/* Value Proposition */}
        <div className="mt-8 space-y-4">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700 mb-3">Why farmers choose us:</p>
          </div>
          
          <div className="grid gap-3">
            <div className="bg-white bg-opacity-60 rounded-lg p-3 text-center">
              <p className="text-sm text-gray-700">📋 Keep all compliance documents organized</p>
            </div>
            <div className="bg-white bg-opacity-60 rounded-lg p-3 text-center">
              <p className="text-sm text-gray-700">⏰ Never miss important deadlines</p>
            </div>
            <div className="bg-white bg-opacity-60 rounded-lg p-3 text-center">
              <p className="text-sm text-gray-700">📱 Access everything on your phone</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}