import { cn } from '@/lib/utils'

const BAR_COUNT = 36
const DURATIONS = [0.82, 0.64, 1.02, 0.74, 0.9, 0.58, 1.1, 0.7, 0.96]

export function Waveform({ active, noisy }: { active: boolean; noisy: boolean }) {
  return (
    <div className="flex h-14 w-full items-center justify-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        const distance = Math.abs(i - BAR_COUNT / 2) / (BAR_COUNT / 2)
        const height = Math.round((1 - distance * 0.7) * 100)
        const duration = DURATIONS[i % DURATIONS.length] * (noisy ? 0.45 : 1)
        return (
          <span
            key={i}
            className={cn(
              'w-1 rounded-full transition-colors',
              active ? 'asha-wave-bar' : '',
              active ? (noisy && i % 5 === 0 ? 'bg-muted-foreground' : 'bg-primary') : 'bg-input',
            )}
            style={{
              height: `${active ? height : 14}%`,
              animationDuration: `${duration}s`,
              animationDelay: `${(i % 7) * -0.13}s`,
            }}
          />
        )
      })}
    </div>
  )
}
