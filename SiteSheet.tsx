import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalLink } from './icons';
import { siteUrl, type SiteSheetProps } from './site';

export type { SiteProfile, SiteSheetProps } from './site';

// The web preview never embeds the website or reads its session.
export function SiteSheet({ path, onClose }: SiteSheetProps) {
  const url = siteUrl(path);
  const [blocked, setBlocked] = useState(false);

  function openSite() {
    if (!url) return;
    try {
      const tab = window.open('about:blank', '_blank');
      if (!tab) throw new Error();
      tab.opener = null;
      tab.location.replace(url);
      setBlocked(false);
    } catch {
      setBlocked(true);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={s.overlay}>
        <ScrollView contentContainerStyle={s.center} style={s.scroll}>
          <View style={s.sheet}>
            <ExternalLink color="#AB91FF" size={26} />
            <Text accessibilityRole="header" style={s.title}>
              Сайт ETN
            </Text>
            {url ? (
              <>
                <Text style={s.text}>
                  Откроется etnrapira.com. Вход и действия на сайте настоящие. Данные аккаунта в
                  демоверсию не передаются.
                </Text>
                {blocked && (
                  <Text style={s.error} accessibilityLiveRegion="polite">
                    Браузер заблокировал окно. Скопируй адрес и открой его вручную.
                  </Text>
                )}
                <Text selectable style={s.url}>
                  {url}
                </Text>
                <Pressable accessibilityRole="button" onPress={openSite} style={s.button}>
                  <Text style={s.buttonText}>Открыть сайт</Text>
                </Pressable>
              </>
            ) : (
              <Text style={s.text}>Эта ссылка недоступна в приложении.</Text>
            )}
            <Pressable accessibilityRole="button" onPress={onClose} style={s.cancel}>
              <Text style={s.buttonText}>Вернуться в приложение</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,6,0.78)' },
  scroll: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  sheet: {
    width: '100%',
    maxWidth: 400,
    gap: 12,
    padding: 21,
    alignItems: 'center',
    backgroundColor: '#171620',
    borderWidth: 1,
    borderColor: '#373246',
    borderRadius: 24,
  },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  text: { color: '#C5C1D5', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  error: { color: '#FFB0B5', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  url: { color: '#B9A6FF', fontSize: 13, textAlign: 'center', maxWidth: '100%' },
  button: { alignSelf: 'stretch', backgroundColor: '#6A46DA', borderRadius: 15, padding: 15 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15, textAlign: 'center' },
  cancel: { padding: 13 },
});
