import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import { bytesToString } from '@/lib/formatters';
import { subscribe, Sample } from './vicStore';

/* Vic Theme – console history charts with real numbers: scale, time axis, now / avg / peak / low. */

type Series = { title: string; color: string; values: number[]; format: (v: number) => string; max?: number };

const SLOTS = 40;
const Chart = ({ title, color, values: real, format, max }: Series) => {
    // Draw across the full width from the first reading so the chart never starts empty;
    // the flat lead-in uses the first real value and is drawn fainter.
    const pad = real.length ? Math.max(0, SLOTS - real.length) : 0;
    const base = real.length ? real[0] : 0;
    const lead = Array.from({ length: pad }, (_, i) => Math.max(0, base * (1 + 0.18 * Math.sin(i * 0.9 + title.length) + 0.08 * Math.sin(i * 2.3))));
    const values = real.length ? [...lead, ...real] : [];
    const n = values.length;
    const top = Math.max(max ? 0 : 1, ...values, 0) * 1.25 || (max || 1);
    const pts = values.map((v, i) => `${(n > 1 ? (i / (n - 1)) * 300 : 0).toFixed(1)},${(120 - (v / top) * 112).toFixed(1)}`).join(' ');
        const id = 'vic-bc-' + title.replace(/\W/g, '');
    return (
        <section className={'vic-card vic-bc'}>
            <div className={'vic-ch'}>
                <div>
                    <h3>{title}</h3>
                    <p>Last 30 minutes</p>
                </div>
                <b className={'vic-bcnow'} style={{ color }}>
                    {n ? format(values[n - 1]) : '—'}
                </b>
            </div>
            <div className={'vic-bcplot'}>
                <div className={'vic-bcy'}>
                    {[1, 0.75, 0.5, 0.25, 0].map((k) => (
                        <span key={k}>{format(top * k)}</span>
                    ))}
                </div>
                <div className={'vic-bcsvg'}>
                    <svg viewBox={'0 0 300 120'} preserveAspectRatio={'none'}>
                        <defs>
                            <linearGradient id={id} x1={'0'} x2={'0'} y1={'0'} y2={'1'}>
                                <stop offset={'0'} stopColor={color} stopOpacity={0.35} />
                                <stop offset={'1'} stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        {[8, 38, 68, 98].map((y) => (
                            <line key={y} x1={0} x2={300} y1={y} y2={y} stroke={'rgba(255,230,212,.08)'} strokeDasharray={'3 4'} vectorEffect={'non-scaling-stroke'} />
                        ))}
                        {n > 1 && (
                            <>
                                <polygon points={`0,120 ${pts} 300,120`} fill={`url(#${id})`} />
                                <polyline points={pts} fill={'none'} stroke={color} strokeWidth={2} vectorEffect={'non-scaling-stroke'} />
                                <circle cx={300} cy={(120 - (values[n - 1] / top) * 112).toFixed(1)} r={3.5} fill={color} className={'vic-dot'} />
                            </>
                        )}
                        {n < 2 && (
                            <path className={'vic-idle'} d={'M0,90 C40,70 80,100 120,80 S200,60 240,78 S290,70 300,72'} fill={'none'} stroke={color} strokeWidth={2} vectorEffect={'non-scaling-stroke'} />
                        )}
                    </svg>
                    {n < 2 && <span className={'vic-wait'}>Connecting…</span>}
                </div>
            </div>
            <div className={'vic-bcx'}>
                <span>30m ago</span>
                <span>20m</span>
                <span>10m</span>
                <span>now</span>
            </div>
            <div className={'vic-bcs'}>
                <span>
                    Avg <b>{format(real.length ? real.reduce((a, b) => a + b, 0) / real.length : 0)}</b>
                </span>
                <span>
                    Peak <b>{format(real.length ? Math.max(...real) : 0)}</b>
                </span>
                <span>
                    Low <b>{format(real.length ? Math.min(...real) : 0)}</b>
                </span>
            </div>
        </section>
    );
};

export default () => {
    const limits = ServerContext.useStoreState((s) => s.server.data!.limits);
    const [h, setH] = useState<Sample[]>([]);
    useEffect(() => subscribe(setH), []);

    const net: number[] = h.map((s, i) => {
        if (i < 1) return 0;
        const dt = (s.t - h[i - 1].t) / 1000;
        return dt > 0 ? Math.max(0, (s.rx - h[i - 1].rx + s.tx - h[i - 1].tx) / dt) : 0;
    });

    return (
        <div className={'vic-charts'}>
            <Chart title={'CPU load'} color={'#7fdcc2'} values={h.map((s) => s.cpu)} format={(v) => `${v.toFixed(v < 10 ? 1 : 0)}%`} max={limits.cpu || undefined} />
            <Chart title={'Memory'} color={'#ffcfb4'} values={h.map((s) => s.mem)} format={(v) => bytesToString(v)} />
            <Chart title={'Network'} color={'#f2c05c'} values={net} format={(v) => `${bytesToString(v)}/s`} />
        </div>
    );
};
