// src/app/farm-setup/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { User } from '@supabase/supabase-js'
import { ArrowRight, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'

// Enhanced validation schema with intelligence fields
const farmSetupSchema = z.object({
  // Basic info
  fullName: z.string().min(2, 'Full name is required'),
  farmName: z.string().min(2, 'Farm name must be at least 2 characters'),
  
  // Location
  state: z.string().min(1, 'Please select your state'),
  postcode: z.string().min(4, 'Please enter your postcode'),
  region: z.string().optional(),
  
  // Farm details
  farmSize: z.number().min(1, 'Please enter farm size'),
  primaryActivities: z.array(z.string()).min(1, 'Select at least one activity'),
  livestockTypes: z.array(z.string()).optional(),
  
  // Certifications
  currentCertifications: z.array(z.string()).optional(),
  desiredCertifications: z.array(z.string()).optional(),
  
  // Pain points
  complianceChallenges: z.array(z.string()).optional(),
})

type FarmSetupData = z.infer<typeof farmSetupSchema>

const AUSTRALIAN_STATES = [
  { value: 'NSW', label: 'New South Wales' },
  { value: 'VIC', label: 'Victoria' },
  { value: 'QLD', label: 'Queensland' },
  { value: 'SA', label: 'South Australia' },
  { value: 'WA', label: 'Western Australia' },
  { value: 'TAS', label: 'Tasmania' },
  { value: 'NT', label: 'Northern Territory' },
  { value: 'ACT', label: 'Australian Capital Territory' },
]

const FARM_ACTIVITIES = [
  { value: 'grazing', label: 'Grazing/Livestock', icon: '🐑' },
  { value: 'cropping', label: 'Cropping', icon: '🌾' },
  { value: 'horticulture', label: 'Horticulture', icon: '🍎' },
  { value: 'dairy', label: 'Dairy', icon: '🥛' },
  { value: 'poultry', label: 'Poultry', icon: '🐔' },
  { value: 'mixed', label: 'Mixed Farming', icon: '🚜' },
  { value: 'processing', label: 'On-farm Processing', icon: '🏭' },
  { value: 'retail', label: 'Direct Retail Sales', icon: '🏪' },
]

const LIVESTOCK_TYPES = [
  { value: 'sheep', label: 'Sheep' },
  { value: 'cattle', label: 'Cattle' },
  { value: 'goats', label: 'Goats' },
  { value: 'pigs', label: 'Pigs' },
  { value: 'horses', label: 'Horses' },
  { value: 'alpacas', label: 'Alpacas/Llamas' },
]

const CERTIFICATIONS = [
  { value: 'organic', label: 'Organic Certification' },
  { value: 'free_range', label: 'Free Range' },
  { value: 'grass_fed', label: 'Grass Fed' },
  { value: 'biodynamic', label: 'Biodynamic' },
  { value: 'animal_welfare', label: 'Animal Welfare Approved' },
  { value: 'food_safety', label: 'Food Safety (HACCP/etc)' },
]

const COMPLIANCE_CHALLENGES = [
  { value: 'tracking_deadlines', label: 'Tracking renewal deadlines' },
  { value: 'form_complexity', label: 'Complex forms and paperwork' },
  { value: 'record_keeping', label: 'Maintaining proper records' },
  { value: 'regulation_changes', label: 'Keeping up with regulation changes' },
  { value: 'multiple_jurisdictions', label: 'Dealing with multiple agencies' },
  { value: 'time_consuming', label: 'Time away from actual farming' },
]

export default function FarmSetupPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState(1)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FarmSetupData>({
    resolver: zodResolver(farmSetupSchema),
    defaultValues: {
      primaryActivities: [],
      livestockTypes: [],
      currentCertifications: [],
      desiredCertifications: [],
      complianceChallenges: [],
    },
  })

  const watchedActivities = watch('primaryActivities') || []
  const watchedLivestock = watch('livestockTypes') || []
  const watchedCertifications = watch('currentCertifications') || []
  const watchedDesired = watch('desiredCertifications') || []
  const watchedChallenges = watch('complianceChallenges') || []

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
      
      if (!user) {
        router.push('/login')
        return
      }

      // Check if farm setup is already complete
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*, farms(*)')
        .eq('id', user.id)
        .single()

      if (profile?.farms) {
        router.push('/dashboard')
      }
    }

    getUser()
  }, [router])

  const toggleArrayValue = (fieldName: keyof FarmSetupData, value: string) => {
    const currentValues = (watch(fieldName) as string[]) || []
    const newValues = currentValues.includes(value)
      ? currentValues.filter((v) => v !== value)
      : [...currentValues, value]
    setValue(fieldName, newValues)
  }

  const onSubmit = async (data: FarmSetupData) => {
  if (!user) return

  setSubmitting(true)
  try {
    // Create the farm with basic data that matches your existing schema
    const { data: farm, error: farmError } = await supabase
      .from('farms')
      .insert({
        name: data.farmName,
        location: `${data.state} ${data.postcode}`,
        farm_type: data.primaryActivities[0] || 'mixed',
        owner_id: user.id,
      })
      .select()
      .single()

    if (farmError) {
      console.error('Farm creation error:', farmError)
      throw farmError
    }

    // Create the user profile
    const { error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        id: user.id,
        email: user.email || '',
        full_name: data.fullName,
        farm_id: farm.id,
        role: 'owner',
      })

    if (profileError) {
      console.error('Profile creation error:', profileError)
      throw profileError
    }

    // TODO: Store enhanced data in separate tables later
    // For now, we've collected the data but only storing basics
    console.log('Enhanced farm data collected:', {
      state: data.state,
      postcode: data.postcode,
      farmSize: data.farmSize,
      primaryActivities: data.primaryActivities,
      livestockTypes: data.livestockTypes,
      currentCertifications: data.currentCertifications,
      desiredCertifications: data.desiredCertifications,
      complianceChallenges: data.complianceChallenges,
    })

    // Success! Redirect to dashboard
    router.push('/dashboard')
  } catch (error) {
    console.error('Error setting up farm:', error)
    alert('There was an error setting up your farm. Please try again.')
  } finally {
    setSubmitting(false)
  }
}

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

  if (!user) {
    return null
  }

  const totalSteps = 4

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Step {step} of {totalSteps}
            </span>
            <span className="text-sm text-gray-500">
              {Math.round((step / totalSteps) * 100)}% complete
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl shadow-xl p-8">
          {/* Step 1: Basic Farm Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Let's start with the basics
                </h2>
                <p className="text-gray-600">
                  This helps us understand your farm and determine which regulations apply to you.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Full Name
                </label>
                <input
                  type="text"
                  {...register('fullName')}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Enter your full name"
                />
                {errors.fullName && (
                  <p className="mt-1 text-sm text-red-600">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Farm Name
                </label>
                <input
                  type="text"
                  {...register('farmName')}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="e.g., Green Valley Farm"
                />
                {errors.farmName && (
                  <p className="mt-1 text-sm text-red-600">{errors.farmName.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State
                  </label>
                  <select
                    {...register('state')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">Select state</option>
                    {AUSTRALIAN_STATES.map((state) => (
                      <option key={state.value} value={state.value}>
                        {state.label}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p className="mt-1 text-sm text-red-600">{errors.state.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Postcode
                  </label>
                  <input
                    type="text"
                    {...register('postcode')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="e.g., 5000"
                  />
                  {errors.postcode && (
                    <p className="mt-1 text-sm text-red-600">{errors.postcode.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Farm Size (hectares)
                </label>
                <input
                  type="number"
                  {...register('farmSize', { valueAsNumber: true })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="e.g., 500"
                />
                {errors.farmSize && (
                  <p className="mt-1 text-sm text-red-600">{errors.farmSize.message}</p>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Farm Activities */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  What activities happen on your farm?
                </h2>
                <p className="text-gray-600">
                  Select all that apply. This determines which regulations you need to comply with.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Primary Activities *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {FARM_ACTIVITIES.map((activity) => (
                    <button
                      key={activity.value}
                      type="button"
                      onClick={() => toggleArrayValue('primaryActivities', activity.value)}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        watchedActivities.includes(activity.value)
                          ? 'border-green-600 bg-green-50 text-green-900'
                          : 'border-gray-200 hover:border-green-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{activity.icon}</span>
                          <span className="font-medium">{activity.label}</span>
                        </div>
                        {watchedActivities.includes(activity.value) && (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
                {errors.primaryActivities && (
                  <p className="mt-2 text-sm text-red-600">{errors.primaryActivities.message}</p>
                )}
              </div>

              {watchedActivities.includes('grazing') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Livestock Types
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {LIVESTOCK_TYPES.map((livestock) => (
                      <button
                        key={livestock.value}
                        type="button"
                        onClick={() => toggleArrayValue('livestockTypes', livestock.value)}
                        className={`p-3 border-2 rounded-lg text-sm transition-all ${
                          watchedLivestock.includes(livestock.value)
                            ? 'border-green-600 bg-green-50 text-green-900'
                            : 'border-gray-200 hover:border-green-300'
                        }`}
                      >
                        {livestock.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Certifications */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Certifications & Standards
                </h2>
                <p className="text-gray-600">
                  Tell us about certifications you have or want. We'll help you maintain compliance.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Current Certifications
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CERTIFICATIONS.map((cert) => (
                    <button
                      key={cert.value}
                      type="button"
                      onClick={() => toggleArrayValue('currentCertifications', cert.value)}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        watchedCertifications.includes(cert.value)
                          ? 'border-green-600 bg-green-50 text-green-900'
                          : 'border-gray-200 hover:border-green-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{cert.label}</span>
                        {watchedCertifications.includes(cert.value) && (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Certifications You're Working Towards (Optional)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CERTIFICATIONS.map((cert) => (
                    <button
                      key={cert.value}
                      type="button"
                      onClick={() => toggleArrayValue('desiredCertifications', cert.value)}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        watchedDesired.includes(cert.value)
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{cert.label}</span>
                        {watchedDesired.includes(cert.value) && (
                          <CheckCircle2 className="w-5 h-5 text-blue-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Pain Points */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  What keeps you up at night?
                </h2>
                <p className="text-gray-600">
                  Tell us your biggest compliance challenges so we can help where it matters most.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Your Compliance Challenges (Select all that apply)
                </label>
                <div className="space-y-3">
                  {COMPLIANCE_CHALLENGES.map((challenge) => (
                    <button
                      key={challenge.value}
                      type="button"
                      onClick={() => toggleArrayValue('complianceChallenges', challenge.value)}
                      className={`w-full p-4 border-2 rounded-lg text-left transition-all ${
                        watchedChallenges.includes(challenge.value)
                          ? 'border-green-600 bg-green-50 text-green-900'
                          : 'border-gray-200 hover:border-green-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{challenge.label}</span>
                        {watchedChallenges.includes(challenge.value) && (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>Next step:</strong> We'll analyze your farm profile and show you exactly which 
                  regulations apply to your operation, what you're missing, and help you get compliant.
                </p>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-2 px-6 py-3 text-gray-700 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < totalSteps ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Continue
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating Your Farm...
                  </>
                ) : (
                  <>
                    Complete Setup
                    <CheckCircle2 className="w-5 h-5" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}