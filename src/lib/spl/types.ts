export type ShelterScale = "SINGLE" | "MULTI";
export type Language = "id" | "en";

export type BooleanFeatureKey =
  | "cashDonation"
  | "contactPerson"
  | "needsAssessment"
  | "procurement"
  | "expiryTracking"
  | "digitalSignature"
  | "recordRecipient"
  | "vulnerablePriority"
  | "csvExport"
  | "publicPortal";

export interface ProductFeatures {
  cashDonation: boolean;
  contactPerson: boolean;
  needsAssessment: boolean;
  procurement: boolean;
  expiryTracking: boolean;
  digitalSignature: boolean;
  recordRecipient: boolean;
  vulnerablePriority: boolean;
  csvExport: boolean;
  publicPortal: boolean;
  shelterScale: ShelterScale;
  language: Language;
}

export interface ProductConfig {
  id: string;
  name: string;
  tagline: string;
  features: ProductFeatures;
}
