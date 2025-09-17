export interface Day {
    name: string;
    isOpen: boolean;
    openTime: string | null;
    closeTime: string | null;
  }
  
  export interface Time {
    label: string;
    value: string;
  }
  
  export interface Location {
    id: string;
    branch: string;
  }
  
  export interface OperatingHours {
    day: string;
    open_time?: string;
    close_time?: string;
    is_closed: boolean;
  }
  
  export interface LocationDetails {
    branch: string;
    street_address: string;
    city: string;
    state: string;
    country: string;
    zip_code: string;
    email: string;
    contact: string;
    hours: Day[];
  } 