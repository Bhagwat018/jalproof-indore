import React from 'react';
import { View } from 'react-native';
import { CivicCardData } from '../../components/CivicImpactCard';

export declare function shareCivicCard(
  cardRef: React.RefObject<View | null>,
  data: CivicCardData
): Promise<void>;
