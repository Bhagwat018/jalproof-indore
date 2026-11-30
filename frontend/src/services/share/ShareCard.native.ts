import React from 'react';
import { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { CivicCardData } from '../../components/CivicImpactCard';

export async function shareCivicCard(
  cardRef: React.RefObject<View | null>,
  _data: CivicCardData
): Promise<void> {
  if (!cardRef.current) return;
  const uri = await captureRef(cardRef, { format: 'png', quality: 0.95 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share JalProof Civic Card' });
  }
}
