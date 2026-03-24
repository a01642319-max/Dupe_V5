export type Role = 'admin' | 'agent' | 'viewer';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  provider: string;
  role: Role;
  agencyId?: string;
  profileCompleted: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  type: 'house' | 'apartment' | 'commercial' | 'land';
  status: 'available' | 'reserved' | 'sold';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  features: {
    bedrooms?: number;
    bathrooms?: number;
    area?: number;
  };
  images: any[];
  createdAt: Date;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  emails: string[];
  phones: string[];
  notes?: string;
  createdAt: Date;
}

export interface Lead {
  id: string;
  contactId: string;
  propertyId?: string;
  status: 'new' | 'contacted' | 'negotiation' | 'won' | 'lost';
  type: 'real_estate' | 'mortgage';
  assignedTo?: string; // userId
  notes?: string;
  createdAt: Date;
}

export interface Plan {
  id: string;
  name: 'free' | 'base' | 'pro' | 'corp';
  price: number;
  features: string[];
}
