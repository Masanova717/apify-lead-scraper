export interface RawPlace {
  title?: string;
  website?: string;
  phone?: string;
  phoneUnformatted?: string;
  address?: string;
  categoryName?: string;
  category?: string;
  [key: string]: unknown;
}

export interface Lead {
  name: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  category: string;
}
