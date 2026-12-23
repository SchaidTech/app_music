#!/usr/bin/env python3
"""Converte uma tablatura Guitar Pro (.gp3/.gp4/.gp5) em JSON para o Desafio 365 dias.
Uso: python3 gp2json.py arquivo.gp5 --dia 1 --titulo "Arpejo em duas cordas" --tags arpejo,dm --nivel 2 --autor "@gabriel.aldanar" [--saida desafio/dia-001.json]
Requer: pip install pyguitarpro"""
import argparse, json, sys
import guitarpro as gp

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('arquivo'); ap.add_argument('--dia', type=int, required=True); ap.add_argument('--titulo'); ap.add_argument('--tags', default='')
    ap.add_argument('--nivel', type=int, default=1); ap.add_argument('--autor', default=''); ap.add_argument('--dica', default=''); ap.add_argument('--faixa', type=int, default=0)
    ap.add_argument('--saida')
    a = ap.parse_args()
    s = gp.parse(a.arquivo); tr = s.tracks[a.faixa]
    afin = [st.value for st in tr.strings][::-1]            # 6ª -> 1ª (MIDI)
    Q = 960.0                                                # ticks por semínima
    notas, tempos, compassos = [], [{'beat': 0, 'bpm': s.tempo}], []
    ult_tempo = s.tempo
    for mi, m in enumerate(tr.measures):
        ini = (m.start - tr.measures[0].start) / Q
        num, den = m.timeSignature.numerator, m.timeSignature.denominator.value
        compassos.append({'inicio': ini, 'tempos': num * 4.0 / den})
        v = m.voices[0]
        for b in v.beats:
            t = (b.start - tr.measures[0].start) / Q
            if b.effect.mixTableChange and b.effect.mixTableChange.tempo and b.effect.mixTableChange.tempo.value != ult_tempo:
                ult_tempo = b.effect.mixTableChange.tempo.value; tempos.append({'beat': t, 'bpm': ult_tempo})
            dur = b.duration.time / Q
            for n in b.notes:
                if n.type.name == 'tie':     # nota ligada: só estende a anterior
                    for k in range(len(notas) - 1, -1, -1):
                        if notas[k]['c'] == n.string and abs(notas[k]['t'] + notas[k]['d'] - t) < 1e-6: notas[k]['d'] += dur; break
                    continue
                if n.type.name == 'dead': continue
                notas.append({'t': round(t, 4), 'd': round(dur, 4), 'c': n.string, 'f': n.value})
    # ligados: o efeito fica na nota de origem no Guitar Pro; aqui marcamos a nota de destino
    orig = {((b.start - tr.measures[0].start) / Q, n.string): n.effect for m in tr.measures for b in m.voices[0].beats for n in b.notes}
    for i, n in enumerate(notas):
        ef = orig.get((n['t'], n['c']))
        prox = next((x for x in notas[i + 1:] if x['c'] == n['c']), None)
        if ef and prox and (ef.hammer or ef.slides): prox['lig'] = 's' if ef.slides else ('p' if prox['f'] < n['f'] else 'h')
    total = compassos[-1]['inicio'] + compassos[-1]['tempos']
    out = {'dia': a.dia, 'titulo': a.titulo or s.title, 'tags': [x for x in a.tags.split(',') if x], 'nivel': a.nivel, 'autor': a.autor, 'dica': a.dica,
           'afinacao': afin, 'tempos': tempos, 'compassos': compassos, 'duracaoBeats': total, 'notas': notas}
    path = a.saida or f'desafio/dia-{a.dia:03d}.json'
    json.dump(out, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{path}: {len(notas)} notas, {len(compassos)} compassos, tempos {tempos}')

if __name__ == '__main__': main()
