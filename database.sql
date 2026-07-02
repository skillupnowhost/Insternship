-- 1. Create Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    phone_number TEXT,
    address TEXT,
    ssn TEXT,
    is_admin BOOLEAN DEFAULT FALSE,
    kyc_status TEXT DEFAULT 'pending', -- pending, in_progress, verified, rejected
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 2. Create KYC Documents Table
CREATE TABLE IF NOT EXISTS public.kyc_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL, -- 'national_id', 'passport', 'address_proof', 'selfie'
    file_url TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    rejection_reason TEXT,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 3. Turn on Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;

-- 4. Policies for Profiles
-- Create a security definer function to check admin status without triggering RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT is_admin FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Users can view and edit their own profile
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Admins can view and update all profiles using the security definer function
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING ( public.is_admin() );
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING ( public.is_admin() );

-- 5. Policies for KYC Documents
-- Users can insert and view their own documents
CREATE POLICY "Users can view own documents" ON public.kyc_documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own documents" ON public.kyc_documents FOR INSERT WITH CHECK (auth.uid() = user_id);
-- Admins can view and update all documents
CREATE POLICY "Admins can view all documents" ON public.kyc_documents FOR SELECT USING ( public.is_admin() );
CREATE POLICY "Admins can update all documents" ON public.kyc_documents FOR UPDATE USING ( public.is_admin() );

-- 6. Trigger to automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, is_admin)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', FALSE);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists to prevent errors on re-run
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 7. Insert the Storage Bucket for KYC Files
INSERT INTO storage.buckets (id, name, public) 
VALUES ('kyc-documents', 'kyc-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for 'kyc-documents' bucket
-- Users can upload files to their own folder (folder name = user_id)
CREATE POLICY "Users can upload their own KYC documents" 
ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'kyc-documents' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Users can read their own documents
CREATE POLICY "Users can read own KYC documents" 
ON storage.objects FOR SELECT 
USING (
    bucket_id = 'kyc-documents' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Admins can read all documents
CREATE POLICY "Admins can read all KYC documents" 
ON storage.objects FOR SELECT 
USING (
    bucket_id = 'kyc-documents' 
    AND (SELECT is_admin FROM public.profiles WHERE id = auth.uid()) = true
);
