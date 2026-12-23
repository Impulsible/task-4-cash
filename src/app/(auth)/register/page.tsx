import { RegisterForm } from '@/components/forms/register-form';

export const metadata = {
  title: 'Create account — Task 4 Cash',
};

export default function RegisterPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-[#172B3A]">Create your account</h1>
      <RegisterForm />
    </div>
  );
}
