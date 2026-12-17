import { DiscoveryItem } from "../../services/discovery";

export interface ExploreMapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface ExploreMapProps {
  items: DiscoveryItem[];
  region: ExploreMapRegion;
  selectedItemId: string | null;
  onSelectItem: (item: DiscoveryItem) => void;
  getIconForCategory: (category: string) => string;
}