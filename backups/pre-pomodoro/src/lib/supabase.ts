import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type ServiceType = {
  id: string;
  description: string;
  average_ticket: number;
  created_at: string;
  updated_at: string;
};

export type ServiceStage = {
  id: string;
  service_type_id: string;
  name: string;
  average_cost: number;
  estimated_hours: number;
  order_index: number;
  created_at: string;
};

export type Employee = {
  id: string;
  full_name: string;
  position: string;
  monthly_cost: number;
  email?: string;
  role?: 'admin' | 'operator';
  auth_user_id?: string;
  created_at: string;
  updated_at: string;
};

export type EmployeeMonthlyHours = {
  id: string;
  employee_id: string;
  year: number;
  month: number;
  total_hours: number;
  created_at: string;
  updated_at: string;
};

export type Delivery = {
  id: string;
  employee_id: string;
  service_stage_id: string;
  delivery_date: string;
  quality_delivered: boolean;
  delivered_on_time: boolean;
  hours_spent: number;
  created_at: string;
  updated_at: string;
};
