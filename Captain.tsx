import React, { useState } from 'react';
import { View, StyleSheet, Modal, ScrollView, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Check, CheckCircle2, Crown, RotateCcw, ShieldCheck, X, Minus, Plus } from './icons';
import { type MatchAction, type MatchState, remainingMaps, selectedMaps, type MapName } from './engine';
import { Tap, Txt, s, color, art, attack, counter, Button, IconTap, Tag } from './ui';
import { players } from './demo';

export const stepName = {
  roster: 'Подтвердить состав',
  ready: 'Готовность',
  ban: 'Бан карты',
  pick: 'Пик карты',
  side: 'Выбор стороны',
  done: 'Итоги VETO',
};
export function Captain({
  state,
  dispatch,
  close,
}: {
  state: MatchState;
  dispatch: (a: MatchAction) => void;
  close: () => void;
}) {
  const { phase, mains, history } = state;
  const { width, height } = useWindowDimensions();
  const [chosen, setChosen] = useState<MapName | null>(null);
  const [ask, setAsk] = useState(false);
  const map = history[history.length - 1]?.map;
  const roster = phase === 'roster',
    ready = phase === 'ready',
    done = phase === 'done';
  const ban = phase === 'ban';
  const step = roster ? 0 : ready ? 1 : done ? 3 : 2;
  const lastBan = ban && history.length > 0;
  const name = done
    ? 'Карты серии'
    : roster
      ? 'Выбери четвёрку'
      : ready
        ? 'Команда готова?'
        : phase === 'side'
          ? 'Выбери сторону'
          : ban
            ? lastBan
              ? 'Последний бан'
              : 'Забань карту'
            : 'Выбери карту';
  const moves = selectedMaps(state);
  return (
    <View style={s.stack}>
      <View style={[s.row, { gap: 5 }]}>
        {['Состав', 'Готовность', 'VETO', 'Итог'].map((l, i) => (
          <View key={l} style={[s.flex, { gap: 7 }]}>
            <View
              style={{
                height: 3,
                backgroundColor: i < step ? color.green : i === step ? color.violet : '#2e2e39',
                borderRadius: 3,
              }}
            />
            <Txt tone={i === step ? color.white : color.low} size={11}>
              {l}
            </Txt>
          </View>
        ))}
      </View>
      <View style={[s.between, { paddingTop: 3 }]}>
        <Txt font="Title" size={17} style={s.flex}>
          {name}
        </Txt>
        {roster ? (
          <Tag tint={mains.length === 4 ? color.green : color.gold}>{mains.length} / 4</Tag>
        ) : !done ? (
          <Tag>ТВОЙ ХОД</Tag>
        ) : (
          <CheckCircle2 size={22} color={color.green} />
        )}
      </View>
      {roster && (
        <>
          <Txt size={13} font="Body" tone={color.low}>
            Чтобы поставить запасного, сначала сними одного из основных игроков.
          </Txt>
          <View style={s.panel}>
            {players.map((p, i) => {
              const picked = mains.includes(i);
              return (
                <Tap
                  key={p}
                  onPress={() => dispatch({ type: 'toggle', index: i })}
                  selected={picked}
                  label={p}
                  disabled={!picked && mains.length === 4}
                  style={[s.row, { paddingHorizontal: 13, paddingVertical: 10 }, i < 4 && s.rule]}
                >
                  <View
                    style={[
                      s.center,
                      {
                        width: 34,
                        height: 34,
                        borderRadius: 12,
                        backgroundColor: ['#49347d', '#283957', '#3b3449', '#223c3f', '#452838'][i],
                      },
                    ]}
                  >
                    <Txt size={13}>{p.slice(0, 2).toUpperCase()}</Txt>
                  </View>
                  <Txt style={{ flexShrink: 1 }}>{p}</Txt>
                  {i === 0 && <Crown color={color.gold} size={16} />}
                  <View style={s.flex} />
                  {!picked && (
                    <Txt tone={color.low} size={11}>
                      Запас
                    </Txt>
                  )}
                  <View
                    style={[
                      s.center,
                      {
                        width: 24,
                        height: 24,
                        borderRadius: 8,
                        backgroundColor: picked ? '#8654f4' : '#3e3d4c',
                      },
                    ]}
                  >
                    {picked ? <Check size={17} color="white" /> : <Plus size={16} color="white" />}
                  </View>
                </Tap>
              );
            })}
          </View>
          <Button
            title="Подтвердить состав"
            icon={ShieldCheck}
            disabled={mains.length !== 4}
            onPress={() => dispatch({ type: 'lock' })}
          />
        </>
      )}
      {ready && (
        <>
          <View style={[s.panel, s.pad, s.stack]}>
            <View style={s.row}>
              <CheckCircle2 color={color.green} size={20} />
              <Txt>Состав зафиксирован</Txt>
            </View>
            <Txt tone={color.low}>{mains.map((i) => players[i]).join('   ·   ')}</Txt>
            <View style={s.rule} />
            <Txt size={13} font="Body">
              Sneakers Esports готовы. В тренировке соперник отвечает автоматически, а VETO начнётся сразу
              после подтверждения.
            </Txt>
          </View>
          <Button
            title="Подтвердить готовность"
            icon={ArrowRight}
            onPress={() => dispatch({ type: 'ready' })}
          />
        </>
      )}
      {(ban || phase === 'pick') && (
        <>
          <Txt tone={color.low} size={13} font="Body">
            {lastBan
              ? 'Оставшаяся карта станет решающей.'
              : ban
                ? 'Выбери карту для исключения. Затем соперник сделает свой бан.'
                : 'Соперник выберет сторону на твоём пике, затем предложит вторую карту.'}
          </Txt>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              rowGap: 10,
            }}
          >
            {remainingMaps(state).map((m) => (
              <Tap
                key={m}
                label={m}
                selected={chosen === m}
                onPress={() => setChosen(chosen === m ? null : m)}
                style={{
                  width: '48.6%',
                  height: 94,
                  overflow: 'hidden',
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: chosen === m ? (ban ? color.hot : color.green) : '#272732',
                }}
              >
                <Image source={art[m]} style={StyleSheet.absoluteFill} />
                <LinearGradient colors={['#11101d0a', '#0d0b1ad9']} style={StyleSheet.absoluteFill} />
                <View style={{ alignItems: 'flex-end', padding: 8 }}>
                  {chosen === m && (
                    <CheckCircle2 color="white" fill={ban ? '#bd2947' : '#158b5d'} size={21} />
                  )}
                </View>
                <Txt font="Title" size={11} style={{ position: 'absolute', bottom: 10, left: 10 }}>
                  {m}
                </Txt>
              </Tap>
            ))}
          </View>
          <Button
            title={(ban ? 'Забанить' : 'Пикнуть') + ' ' + (chosen || 'карту')}
            disabled={!chosen}
            onPress={() => {
              if (chosen) dispatch({ type: 'map', map: chosen });
              setChosen(null);
            }}
            icon={ban ? Minus : Plus}
          />
        </>
      )}
      {phase === 'side' && map && (
        <Modal visible transparent animationType="fade" onRequestClose={close}>
          <View style={[s.center, { flex: 1, padding: 18, backgroundColor: '#05050bed' }]}>
            <ScrollView
              style={{
                flexGrow: 0,
                maxHeight: height - 66,
                width: '100%',
                maxWidth: 395,
                borderRadius: 26,
              }}
              contentContainerStyle={{ overflow: 'hidden', borderRadius: 26 }}
              bounces={false}
            >
              <Image source={art[map]} style={StyleSheet.absoluteFill} />
              <LinearGradient
                colors={['#0b071be6', '#2c175143', '#080817fa']}
                style={StyleSheet.absoluteFill}
              />
              <View style={{ padding: 18, gap: 5 }}>
                <View style={s.between}>
                  <Tag tint="#e1d6ff">ПИК СОПЕРНИКА</Tag>
                  <IconTap label="Вернуться к матчам" icon={X} onPress={close} />
                </View>
                <Txt font="Title" size={23}>
                  {map}
                </Txt>
                <Txt size={14}>За какую сторону начнёт Amnyam Team?</Txt>
                <View style={[s.row, { height: Math.min(height * 0.38, 300), overflow: 'hidden' }]}>
                  <Image
                    source={attack}
                    style={{ position: 'absolute', width: '64%', height: '120%', top: '7%', left: '-7%' }}
                    contentFit="contain"
                    contentPosition="top"
                  />
                  <Image
                    source={counter}
                    style={{
                      position: 'absolute',
                      width: '64%',
                      height: '174%',
                      top: '3%',
                      right: '-7%',
                    }}
                    contentFit="contain"
                    contentPosition="top"
                  />
                  <LinearGradient
                    colors={['#0d0b1700', '#0d0b17ca']}
                    style={{ height: 65, position: 'absolute', bottom: 0, left: 0, right: 0 }}
                  />
                </View>
                <View style={s.row}>
                  {(['T', 'CT'] as const).map((side, i) => (
                    <Tap
                      key={side}
                      label={i ? 'КТ' : 'Т'}
                      onPress={() => dispatch({ type: 'side', side })}
                      style={[
                        s.flex,
                        s.center,
                        { height: 58, backgroundColor: i ? '#3176ec' : '#ff922b', borderRadius: 15 },
                      ]}
                    >
                      <Txt font="Title" size={19} tone={i ? 'white' : '#351a04'}>
                        {i ? 'КТ' : 'Т'}
                      </Txt>
                    </Tap>
                  ))}
                </View>
                <View style={s.row}>
                  {['Террористы', 'Контртеррористы'].map((v) => (
                    <Txt key={v} size={width < 355 ? 10 : 12} style={[s.flex, { textAlign: 'center' }]}>
                      {v}
                    </Txt>
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>
        </Modal>
      )}
      {done &&
        moves.map((m, i) => (
          <View key={m.map} style={[s.panel, { height: 94 }]}>
            <Image source={art[m.map]} style={StyleSheet.absoluteFill} />
            <LinearGradient
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              colors={['#0c0b17f9', '#100d20a0', '#11091c42']}
              style={StyleSheet.absoluteFill}
            />
            <View style={[s.pad, { gap: 3 }]}>
              <Txt size={11} tone="#ddd2ff">
                0{i + 1} / {i === 2 ? 'РЕШАЮЩАЯ' : i ? 'ПИК SK' : 'ПИК AT'}
              </Txt>
              <Txt font="Title" size={16}>
                {m.map}
              </Txt>
              <Txt size={12}>
                {m.sideA ? 'AT — ' + m.sideA + '    /    SK — ' + m.sideB : 'Стороны определят в игре'}
              </Txt>
            </View>
          </View>
        ))}
      {history.length > 0 && (
        <View style={[s.panel, s.pad, s.stack]}>
          <Txt>История VETO</Txt>
          {history.map((m) => (
            <View key={m.map} style={[s.row, { gap: 6 }]}>
              <Txt size={12} tone={color.low} style={{ width: 22 }}>
                {m.team === 'A' ? 'AT' : m.team === 'B' ? 'SK' : '—'}
              </Txt>
              <Txt
                size={12}
                style={{ width: 43 }}
                tone={m.kind === 'ban' ? color.hot : m.kind === 'pick' ? color.green : color.violet}
              >
                {m.kind === 'ban' ? 'Бан' : m.kind === 'pick' ? 'Пик' : 'Итог'}
              </Txt>
              <Txt size={12} style={s.flex}>
                {m.map}
              </Txt>
              {m.sideA && (
                <Txt size={11} tone={color.low}>
                  AT {m.sideA} · SK {m.sideB}
                </Txt>
              )}
            </View>
          ))}
        </View>
      )}
      {done && <Button title="К матчам" onPress={close} icon={ArrowRight} />}
      <Txt tone={color.low} size={12} font="Body">
        Тренировка капитана. Все решения остаются на этом устройстве. Вместо соперника играет бот.
      </Txt>
      {ask ? (
        <View style={[s.panel, s.pad, s.stack]}>
          <Txt>Сбросить состав и историю этой тренировки?</Txt>
          <Button
            title="Сбросить тренировку"
            onPress={() => {
              setAsk(false);
              setChosen(null);
              dispatch({ type: 'reset' });
            }}
          />
          <Button title="Отмена" quiet onPress={() => setAsk(false)} />
        </View>
      ) : (
        <Tap style={[s.row, s.center, { padding: 12 }]} onPress={() => setAsk(true)}>
          <RotateCcw color={color.low} size={15} />
          <Txt size={13} tone={color.low}>
            Начать заново
          </Txt>
        </Tap>
      )}
    </View>
  );
}
