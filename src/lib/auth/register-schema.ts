import { z } from 'zod';
import { isValidAadhaar, isValidGstin, isValidLicense, isValidVehicleNumber, panProblem, type SellerTaxIdRule } from '../kyc';
import { emailField, newPasswordField } from './schemas';

export type SignUpRole = 'BUYER' | 'SELLER' | 'DELIVERY';

const base = z.object({
  role: z.enum(['BUYER', 'SELLER', 'DELIVERY']),
  name: z.string().trim().min(1, 'Enter your full name').max(80, 'Keep it under 80 characters'),
  email: emailField,
  phone: z.string().regex(/^(\d{10})?$/, 'Phone number must be 10 digits'),
  password: newPasswordField,
  aadhaar: z.string(),
  gstin: z.string(),
  pan: z.string(),
  aadhaarImage: z.string(),
  licenseNumber: z.string(),
  licenseImage: z.string(),
  vehicleType: z.string(),
  vehicleNumber: z.string(),
  address: z.string(),
});

export type RegisterForm = z.infer<typeof base>;

export const emptyRegisterForm: RegisterForm = {
  role: 'BUYER',
  name: '',
  email: '',
  phone: '',
  password: '',
  aadhaar: '',
  gstin: '',
  pan: '',
  aadhaarImage: '',
  licenseNumber: '',
  licenseImage: '',
  vehicleType: '',
  vehicleNumber: '',
  address: '',
};

/** Which of GST / PAN is required right now (under EITHER, filling one makes the other optional). */
export function taxIdRequirement(rule: SellerTaxIdRule, gstin: string, pan: string) {
  return {
    gst: rule === 'EITHER' ? !pan : rule === 'BOTH_REQUIRED' || rule === 'GST_REQUIRED',
    pan: rule === 'EITHER' ? !gstin : rule === 'BOTH_REQUIRED' || rule === 'PAN_REQUIRED',
  };
}

/** The website's sign-up checks (frontend/app/register/page.tsx), shown under each field. */
export function registerSchema(rule: SellerTaxIdRule) {
  return base.superRefine((v, ctx) => {
    const add = (path: keyof RegisterForm, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const isSeller = v.role === 'SELLER';
    const isDelivery = v.role === 'DELIVERY';

    if (isDelivery && v.phone.length !== 10) add('phone', 'Delivery partners need a 10-digit phone number — buyers and shops will call you on it.');
    if (isSeller || isDelivery) {
      if (v.aadhaar.length !== 12) add('aadhaar', `Aadhaar number must be exactly 12 digits — you entered ${v.aadhaar.length}.`);
      else if (!isValidAadhaar(v.aadhaar)) add('aadhaar', 'This Aadhaar number is not valid. Please check it against your Aadhaar card.');
    }

    if (isDelivery) {
      if (!v.aadhaarImage) add('aadhaarImage', 'Please add a photo of your Aadhaar card.');
      if (!isValidLicense(v.licenseNumber)) add('licenseNumber', 'Not a valid licence number. It looks like "UP14 20190012345" on your licence.');
      if (!v.licenseImage) add('licenseImage', 'Please add a photo of your driving licence.');
      if (!v.vehicleType) add('vehicleType', 'Please choose your vehicle.');
      else if (v.vehicleType !== 'BICYCLE' && !isValidVehicleNumber(v.vehicleNumber)) {
        add('vehicleNumber', 'Not a valid vehicle number. It looks like "UP15 AB 1234" on your number plate.');
      }
      if (v.address.trim().length < 10) add('address', 'Please enter your full address.');
    }

    if (isSeller) {
      const need = taxIdRequirement(rule, v.gstin, v.pan);
      if (rule === 'EITHER' && !v.gstin && !v.pan) add('gstin', "Enter your GST number — or your PAN below if you don't have GST.");
      else {
        if (need.gst && !v.gstin) add('gstin', 'Please enter your GST number.');
        if (need.pan && !v.pan) add('pan', 'Please enter your PAN number.');
      }
      if (v.gstin && v.gstin.length !== 15) add('gstin', `GST number must be exactly 15 characters — you entered ${v.gstin.length}.`);
      else if (v.gstin && !isValidGstin(v.gstin)) add('gstin', 'This GST number is not valid. Please check it against your GST certificate.');
      if (v.pan && v.pan.length !== 10) add('pan', `PAN must be exactly 10 characters — you entered ${v.pan.length}.`);
      else if (v.pan) {
        const problem = panProblem(v.pan, v.name, v.gstin);
        if (problem) add('pan', problem);
      }
    }
  });
}
