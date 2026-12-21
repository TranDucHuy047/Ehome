import {
  AirVent,
  ArrowUpDown,
  BedDouble,
  Bike,
  CookingPot,
  DoorClosed,
  PawPrint,
  Refrigerator,
  ShieldCheck,
  Sun,
  WashingMachine,
  Wifi,
} from "lucide-react";
import type { AmenityKey } from "@/types/database";

interface AmenityIconProps {
  amenity: AmenityKey;
  className?: string;
}

export function AmenityIcon({ amenity, className = "h-3.5 w-3.5" }: AmenityIconProps) {
  switch (amenity) {
    case "ac":
      return <AirVent className={className} />;
    case "washer":
      return <WashingMachine className={className} />;
    case "fridge":
      return <Refrigerator className={className} />;
    case "bed":
      return <BedDouble className={className} />;
    case "wardrobe":
      return <DoorClosed className={className} />;
    case "kitchen":
      return <CookingPot className={className} />;
    case "balcony":
      return <Sun className={className} />;
    case "elevator":
      return <ArrowUpDown className={className} />;
    case "parking":
      return <Bike className={className} />;
    case "security":
      return <ShieldCheck className={className} />;
    case "wifi":
      return <Wifi className={className} />;
    case "pet":
      return <PawPrint className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}
