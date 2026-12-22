import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, LockKeyhole, X } from './icons';
import { WebView } from 'react-native-webview';
import { SITE, isSiteUrl, profileScript, readProfile, siteUrl, type SiteSheetProps } from './site';

export type { SiteProfile, SiteSheetProps } from './site';

export function SiteSheet(props: SiteSheetProps) {
  return <SiteSession key={props.path} {...props} />;
}

function SiteSession({ path, onClose, onProfile }: SiteSheetProps) {
  const url = siteUrl(path);
  const ref = useRef<WebView<unknown>>(null);
  const page = useRef(0);
  const resumeTarget = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const error = url ? failure : 'Эта ссылка недоступна в приложении.';
  const requestedSignIn = /^\/(?:login|logout|register)\.php$/.test(path);

  useEffect(() => {
    if (!loading || error) return;
    const timeout = setTimeout(() => {
      setFailure('Сайт долго не отвечает. Проверь подключение к интернету.');
    }, 30000);
    return () => clearTimeout(timeout);
  }, [loading, error, attempt]);

  function back() {
    if (canGoBack && !error) ref.current?.goBack();
    else onClose();
  }

  function startOver() {
    // Re-open the initial GET. Never replay a form submission.
    page.current++;
    resumeTarget.current = false;
    setCanGoBack(false);
    setNotice('');
    setFailure('');
    setLoading(true);
    setAttempt((n) => n + 1);
  }

  function blockExternal() {
    setNotice('Здесь можно открывать только страницы etnrapira.com.');
    return false;
  }

  function allowed(current: string) {
    if (isSiteUrl(current)) return true;
    ref.current?.stopLoading();
    setFailure('Переход за пределы ETN заблокирован.');
    return false;
  }

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={back}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <SafeAreaView style={s.body}>
        <View style={s.header}>
          <Pressable
            onPress={back}
            disabled={!canGoBack || !!error}
            style={s.control}
            accessibilityRole="button"
            accessibilityLabel="Назад по сайту"
          >
            {canGoBack && !error && <ChevronLeft size={24} color="#fff" />}
          </Pressable>
          <View style={s.title}>
            <View style={s.address}>
              <LockKeyhole size={13} color="#AB91FF" />
              <Text style={s.host}>etnrapira.com</Text>
            </View>
            <Text style={s.hint}>Сайт ETN · реальные действия</Text>
          </View>
          <Pressable
            style={s.control}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Закрыть сайт"
          >
            <X color="#fff" size={22} />
          </Pressable>
        </View>
        {!!notice && !error && (
          <Pressable
            style={s.notice}
            onPress={() => setNotice('')}
            accessibilityRole="button"
            accessibilityHint="Скрыть сообщение"
          >
            <Text style={s.text}>{notice}</Text>
            <X size={15} color="#fff" />
          </Pressable>
        )}
        {error || !url ? (
          <View style={s.center}>
            <Text style={s.text} accessibilityLiveRegion="polite">
              {error}
            </Text>
            <Pressable style={s.retry} onPress={url ? startOver : onClose} accessibilityRole="button">
              <Text style={s.host}>{url ? 'Открыть заново' : 'Закрыть'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.body}>
            <WebView<unknown>
              key={attempt}
              ref={ref}
              style={s.body}
              source={{ uri: url }}
              // WebView automatically hands unmatched origins to the OS.
              // Route every request through the exact origin check instead.
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={(request) => isSiteUrl(request.url) || blockExternal()}
              setSupportMultipleWindows
              onOpenWindow={() => setNotice('Открытие новых окон отключено.')}
              javaScriptCanOpenWindowsAutomatically={false}
              allowsLinkPreview={false}
              mixedContentMode="never"
              thirdPartyCookiesEnabled={false}
              sharedCookiesEnabled={false}
              mediaCapturePermissionGrantType="deny"
              dataDetectorTypes="none"
              geolocationEnabled={false}
              allowFileAccess={false}
              allowFileAccessFromFileURLs={false}
              allowUniversalAccessFromFileURLs={false}
              saveFormDataDisabled
              onLoadStart={({ nativeEvent }) => {
                page.current++;
                if (!allowed(nativeEvent.url)) return;
                setNotice('');
                setLoading(true);
                if (/^\/(?:logout|login)\.php(?:[?#]|$)/.test(nativeEvent.url.slice(SITE.length))) {
                  onProfile(null);
                }
              }}
              onNavigationStateChange={(nav) => {
                if (allowed(nav.url)) setCanGoBack(nav.canGoBack);
              }}
              onLoad={({ nativeEvent }) => {
                const current = nativeEvent.url;
                if (!allowed(current)) return;
                setLoading(false);
                const route = current.slice(SITE.length).split(/[?#]/)[0];
                if (route === '/login.php' || route === '/logout.php') {
                  onProfile(null);
                  resumeTarget.current = !requestedSignIn && !current.includes('logged_out=1');
                  return;
                }
                if (/^\/(?:register|forgot-password|reset-password)\.php$/.test(route)) return;
                if (page.current > 0) ref.current?.injectJavaScript(profileScript(page.current));
              }}
              onMessage={({ nativeEvent }) => {
                const { url: current, data } = nativeEvent;
                const summary = readProfile(current, data, page.current);
                if (summary === undefined) return;
                onProfile(summary);
                if (summary && resumeTarget.current) {
                  resumeTarget.current = false;
                  const route = current.slice(SITE.length).split(/[?#]/)[0];
                  if (route === '/' || route === '/index.php') startOver();
                }
              }}
              onError={() => setFailure('Не удалось открыть ETN. Проверь подключение к интернету.')}
              onHttpError={({ nativeEvent: e }) => {
                if (e.statusCode >= 500) setFailure('Сайт ETN временно недоступен.');
                else if (e.statusCode === 404) setFailure('Страница ETN не найдена.');
              }}
              onContentProcessDidTerminate={() => setFailure('Просмотр страницы прервался.')}
              onRenderProcessGone={() => setFailure('Просмотр страницы прервался.')}
            />
            {loading && (
              <View style={s.overlay}>
                <ActivityIndicator size="large" color="#AB91FF" accessibilityLabel="Открываем ETN" />
              </View>
            )}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  body: { flex: 1, backgroundColor: '#0B0B11' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#302C42',
  },
  control: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, alignItems: 'center', gap: 3 },
  address: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  host: { color: '#fff', fontSize: 15, fontWeight: '700' },
  hint: { color: '#B9B5CA', fontSize: 12, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 22 },
  text: { color: '#EBE9F7', flexShrink: 1, textAlign: 'center', fontSize: 15, lineHeight: 21 },
  retry: { backgroundColor: '#6A46DA', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 15 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#261F3B',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B0B11',
  },
});
