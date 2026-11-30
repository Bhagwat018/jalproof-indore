import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronDown, Droplets, Eye, EyeOff, MapPin, Search, X } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { fetchWards } from '../../src/services/api';
import { COLORS, FONTS, SHADOW_CARD } from '../../src/theme/tokens';
import { IndoreWard } from '../../src/types';

export default function SignupScreen() {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [wards, setWards] = useState<IndoreWard[]>([]);
  const [selectedWard, setSelectedWard] = useState<IndoreWard | null>(null);
  const [wardModalOpen, setWardModalOpen] = useState(false);
  const [wardSearch, setWardSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWards()
      .then((list) => {
        setWards(list);
        if (list.length > 0) setSelectedWard(list[0]);
      })
      .catch(() => {
        const fallback: IndoreWard[] = [
          { id: 'IMC-W54', number: 54, name: 'Vijay Nagar', zone: 'Zone 11' },
          { id: 'IMC-W62', number: 62, name: 'Bhawarkua', zone: 'Zone 13' },
          { id: 'IMC-W45', number: 45, name: 'New Palasia', zone: 'Zone 10' },
          { id: 'IMC-W68', number: 68, name: 'Rajwada', zone: 'Zone 03' },
          { id: 'IMC-W36', number: 36, name: 'Nipania', zone: 'Zone 19' },
        ];
        setWards(fallback);
        setSelectedWard(fallback[0]);
      });
  }, []);

  const pickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setAvatarUri(res.assets[0].uri);
    }
  };

  const handleSignup = async () => {
    if (!name.trim() || password.length < 4 || !selectedWard) {
      setError('Full name, password (min 4 chars), and Indore ward are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signup({
        name: name.trim(),
        password,
        indore_ward: selectedWard.id,
        avatarUri,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredWards = wards.filter(
    (w) =>
      w.name.toLowerCase().includes(wardSearch.toLowerCase()) ||
      w.id.toLowerCase().includes(wardSearch.toLowerCase()) ||
      String(w.number).includes(wardSearch)
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.brandRow}>
            <View style={styles.logoBox}>
              <Droplets size={22} color={COLORS.primary} strokeWidth={1.75} />
            </View>
            <View>
              <Text style={styles.brandTitle}>JalProof Indore</Text>
              <Text style={styles.brandSub}>Resident Registration</Text>
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.avatarRow}>
            <Pressable style={styles.avatarCircle} onPress={pickAvatar}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <Camera size={22} color={COLORS.textSecondary} strokeWidth={1.75} />
              )}
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Profile Photo (Optional)</Text>
              <Text style={styles.hint}>Only your small avatar is uploaded.</Text>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Priya Verma"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Minimum 4 characters"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <Pressable
                style={styles.eyeBtn}
                onPress={() => setShowPassword((v) => !v)}
              >
                {showPassword ? (
                  <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} color={COLORS.textSecondary} strokeWidth={1.75} />
                )}
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Indore Municipal Ward</Text>
            <Pressable
              style={styles.wardSelector}
              onPress={() => setWardModalOpen(true)}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color={COLORS.primary} strokeWidth={1.75} />
                <Text style={styles.wardText}>
                  {selectedWard
                    ? `Ward ${selectedWard.number} — ${selectedWard.name}`
                    : 'Select Indore Ward'}
                </Text>
              </View>
              <ChevronDown size={16} color={COLORS.textSecondary} strokeWidth={1.75} />
            </Pressable>
          </View>

          <Pressable
            style={[styles.primaryBtn, submitting && styles.btnDisabled]}
            onPress={handleSignup}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>Create Account</Text>
            )}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already registered? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={styles.linkText}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>

      <Modal visible={wardModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Indore Ward</Text>
              <Pressable onPress={() => setWardModalOpen(false)}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
              </Pressable>
            </View>
            <View style={styles.searchWrap}>
              <Search size={16} color={COLORS.textMuted} strokeWidth={1.75} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search ward name or number..."
                placeholderTextColor={COLORS.textMuted}
                value={wardSearch}
                onChangeText={setWardSearch}
              />
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {filteredWards.map((w) => (
                <Pressable
                  key={w.id}
                  style={[
                    styles.wardItem,
                    selectedWard?.id === w.id && styles.wardItemActive,
                  ]}
                  onPress={() => {
                    setSelectedWard(w);
                    setWardModalOpen(false);
                  }}
                >
                  <Text style={styles.wardItemName}>
                    Ward {w.number} — {w.name}
                  </Text>
                  <Text style={styles.wardItemMeta}>
                    {w.id} · {w.zone}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 24,
    gap: 14,
    ...SHADOW_CARD,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  brandSub: { fontSize: 12, color: COLORS.textSecondary },
  errorBox: { backgroundColor: COLORS.rejectedBg, padding: 10, borderRadius: 6 },
  errorText: { color: COLORS.rejectedText, fontSize: 13 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 56, height: 56 },
  hint: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.bg,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    backgroundColor: COLORS.bg,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  wardSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: COLORS.bg,
  },
  wardText: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '500' },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 4 },
  footerText: { fontSize: 13, color: COLORS.textSecondary },
  linkText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    backgroundColor: COLORS.bg,
  },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14, color: COLORS.textPrimary },
  wardItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  wardItemActive: { backgroundColor: COLORS.primaryLight },
  wardItemName: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  wardItemMeta: { fontSize: 12, fontFamily: FONTS.mono, color: COLORS.textSecondary, marginTop: 2 },
});
