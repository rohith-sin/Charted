import type { StateCode } from '../types'

export interface IndianState {
  code: StateCode
  name: string
  kind: 'STATE' | 'UT'
}

// India's 28 states and 8 union territories. The two-letter codes are Charted's own
// internal ids (stable, used in stored visits), not ISO 3166-2 codes.
export const STATES: readonly IndianState[] = [
  { code: 'AP', name: 'Andhra Pradesh', kind: 'STATE' },
  { code: 'AR', name: 'Arunachal Pradesh', kind: 'STATE' },
  { code: 'AS', name: 'Assam', kind: 'STATE' },
  { code: 'BR', name: 'Bihar', kind: 'STATE' },
  { code: 'CG', name: 'Chhattisgarh', kind: 'STATE' },
  { code: 'GA', name: 'Goa', kind: 'STATE' },
  { code: 'GJ', name: 'Gujarat', kind: 'STATE' },
  { code: 'HR', name: 'Haryana', kind: 'STATE' },
  { code: 'HP', name: 'Himachal Pradesh', kind: 'STATE' },
  { code: 'JH', name: 'Jharkhand', kind: 'STATE' },
  { code: 'KA', name: 'Karnataka', kind: 'STATE' },
  { code: 'KL', name: 'Kerala', kind: 'STATE' },
  { code: 'MP', name: 'Madhya Pradesh', kind: 'STATE' },
  { code: 'MH', name: 'Maharashtra', kind: 'STATE' },
  { code: 'MN', name: 'Manipur', kind: 'STATE' },
  { code: 'ML', name: 'Meghalaya', kind: 'STATE' },
  { code: 'MZ', name: 'Mizoram', kind: 'STATE' },
  { code: 'NL', name: 'Nagaland', kind: 'STATE' },
  { code: 'OD', name: 'Odisha', kind: 'STATE' },
  { code: 'PB', name: 'Punjab', kind: 'STATE' },
  { code: 'RJ', name: 'Rajasthan', kind: 'STATE' },
  { code: 'SK', name: 'Sikkim', kind: 'STATE' },
  { code: 'TN', name: 'Tamil Nadu', kind: 'STATE' },
  { code: 'TS', name: 'Telangana', kind: 'STATE' },
  { code: 'TR', name: 'Tripura', kind: 'STATE' },
  { code: 'UP', name: 'Uttar Pradesh', kind: 'STATE' },
  { code: 'UK', name: 'Uttarakhand', kind: 'STATE' },
  { code: 'WB', name: 'West Bengal', kind: 'STATE' },
  { code: 'AN', name: 'Andaman and Nicobar Islands', kind: 'UT' },
  { code: 'CH', name: 'Chandigarh', kind: 'UT' },
  { code: 'DH', name: 'Dadra and Nagar Haveli and Daman and Diu', kind: 'UT' },
  { code: 'DL', name: 'Delhi', kind: 'UT' },
  { code: 'JK', name: 'Jammu and Kashmir', kind: 'UT' },
  { code: 'LA', name: 'Ladakh', kind: 'UT' },
  { code: 'LD', name: 'Lakshadweep', kind: 'UT' },
  { code: 'PY', name: 'Puducherry', kind: 'UT' },
]

export const STATE_BY_CODE: ReadonlyMap<StateCode, IndianState> = new Map(STATES.map((s) => [s.code, s]))
