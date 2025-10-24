export interface Farm {
  id: string
  name: string
  location?: string
  farm_type?: string
  owner_id: string
  created_at: string
}

export interface UserProfile {
  id: string
  email?: string
  full_name?: string
  farm_id?: string
  role: string
  created_at: string
}

export interface Document {
  id: string
  farm_id: string
  title: string
  category?: string
  file_path?: string
  expiry_date?: string
  created_at: string
}

export interface ComplianceItem {
  id: string
  farm_id: string
  regulation_area: string
  requirement: string
  status: 'pending' | 'completed' | 'overdue'
  due_date?: string
  created_at: string
}