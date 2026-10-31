export interface PincodeServiceability {
  pincode: string;
  isServiceable: boolean;
  city: string;
  state: string;
  courierPartner: 'Delhivery Express' | 'BlueDart Air' | 'Ecom Express' | 'Shadowfax';
  estimatedDays: number;
  deliveryDateStr: string;
  isCodAvailable: boolean;
  shippingFee: number;
}

// Indian Pincode lookup database & calculator
const PINCODE_MAP: Record<string, { city: string; state: string; days: number }> = {
  '560103': { city: 'Bengaluru (Bellandur)', state: 'Karnataka', days: 2 },
  '560001': { city: 'Bengaluru (MG Road)', state: 'Karnataka', days: 2 },
  '110001': { city: 'New Delhi (Connaught Place)', state: 'Delhi', days: 2 },
  '400001': { city: 'Mumbai (Fort)', state: 'Maharashtra', days: 2 },
  '600001': { city: 'Chennai (Parrys)', state: 'Tamil Nadu', days: 3 },
  '700001': { city: 'Kolkata (BBD Bagh)', state: 'West Bengal', days: 3 },
  '500001': { city: 'Hyderabad (Abids)', state: 'Telangana', days: 2 },
  '380001': { city: 'Ahmedabad (Lal Darwaja)', state: 'Gujarat', days: 3 },
  '302001': { city: 'Jaipur (MI Road)', state: 'Rajasthan', days: 3 },
  '201301': { city: 'Noida (Sector 18)', state: 'Uttar Pradesh', days: 2 },
  '122001': { city: 'Gurugram (Cyber City)', state: 'Haryana', days: 2 },
  '411001': { city: 'Pune (Camp)', state: 'Maharashtra', days: 2 },
  '682001': { city: 'Kochi (Ernakulam)', state: 'Kerala', days: 3 },
};

export function checkPincodeServiceability(pincode: string): PincodeServiceability {
  const cleanPin = pincode.trim().replace(/\D/g, '');
  if (cleanPin.length !== 6) {
    return {
      pincode: cleanPin,
      isServiceable: false,
      city: 'Unknown',
      state: 'Unknown',
      courierPartner: 'Delhivery Express',
      estimatedDays: 0,
      deliveryDateStr: 'Invalid 6-digit PIN',
      isCodAvailable: false,
      shippingFee: 70,
    };
  }

  const lookup = PINCODE_MAP[cleanPin];
  const city = lookup ? lookup.city : 'District Center (Tier-2 Hub)';
  const state = lookup ? lookup.state : 'India';
  const estimatedDays = lookup ? lookup.days : 4;

  const targetDate = new Date(Date.now() + estimatedDays * 86400000);
  const deliveryDateStr = targetDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return {
    pincode: cleanPin,
    isServiceable: true,
    city,
    state,
    courierPartner: estimatedDays <= 2 ? 'BlueDart Air' : 'Delhivery Express',
    estimatedDays,
    deliveryDateStr,
    isCodAvailable: true,
    shippingFee: 0, // Free delivery across standard orders
  };
}
