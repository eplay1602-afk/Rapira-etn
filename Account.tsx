import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowUpRight,
  MessagesSquare,
  Shield,
  ArrowLeftRight,
  Star,
  LifeBuoy,
  LogOut,
  Users,
} from './icons';
import { color, s, Button, Txt, Section, jersey, Menu } from './ui';
import type { SiteProfile } from './site';

export function Account({
  profile,
  open,
  bookmarks,
  saved,
}: {
  profile: SiteProfile | null;
  open: (path: string) => void;
  bookmarks: () => void;
  saved: boolean;
}) {
  return (
    <View style={s.stack}>
      <View style={s.panel}>
        <Image source={jersey} style={StyleSheet.absoluteFill} contentPosition="center" />
        <LinearGradient
          colors={['#211538ef', '#1b132aaa', '#190f2020']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.3 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[s.pad, s.stack]}>
          <Txt size={19} font="Title" numberOfLines={2}>
            {profile?.nickname ?? 'Аккаунт ETN'}
          </Txt>
          <Txt size={13} font="Body" tone="#e6dff9" style={{ maxWidth: '75%' }}>
            {profile
              ? 'Данные с сайта ETN'
              : Platform.OS === 'web'
                ? 'В браузере вход откроется на сайте ETN.'
                : 'Войди через сайт ETN, чтобы посмотреть свою статистику.'}
          </Txt>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button
              title={profile ? 'Открыть профиль' : 'Войти через ETN'}
              icon={ArrowUpRight}
              onPress={() => open(profile ? '/profile.php' : '/login.php')}
            />
          </View>
        </View>
      </View>
      {profile && (
        <>
          <Section title="Статистика" right="Обновить" onPress={() => open('/profile.php')} />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              rowGap: 10,
            }}
          >
            {[
              ['PTS', profile.pts],
              ['Матчи', profile.matches],
              ['MVP', profile.mvp],
              ['Убийства', profile.kills],
              ['Смерти', profile.deaths],
              ['Помощь', profile.assists],
            ].map(([label, v]) => (
              <View key={String(label)} style={[s.panel, { width: '31.8%', padding: 12 }]}>
                <Txt tone={color.low} size={11}>
                  {label}
                </Txt>
                <Txt font="Title" size={16} numberOfLines={1} adjustsFontSizeToFit>
                  {v ?? '—'}
                </Txt>
              </View>
            ))}
          </View>
        </>
      )}
      <View style={s.panel}>
        <Menu
          title="Избранные матчи"
          icon={Star}
          sub={saved ? 'На этом устройстве' : 'До закрытия приложения'}
          onPress={bookmarks}
        />
      </View>
      <Section title="На сайте ETN" />
      <View style={s.panel}>
        <Menu title="Чат и друзья" icon={MessagesSquare} external onPress={() => open('/etn-talk.php')} />
        <Menu title="Мой клан" icon={Shield} external onPress={() => open('/clan.php')} />
        <Menu title="Все кланы" icon={Users} external onPress={() => open('/community-clans.php')} />
        <Menu title="Трансферы" icon={ArrowLeftRight} external onPress={() => open('/transfers.php')} />
        <Menu title="Поддержка" icon={LifeBuoy} external onPress={() => open('/tickets.php')} />
        {profile && (
          <Menu title="Выйти из ETN" icon={LogOut} external onPress={() => open('/logout.php')} />
        )}
      </View>
      <Txt size={12} font="Body" tone={color.low}>
        ETN Rapira · 0.1.0
      </Txt>
    </View>
  );
}
