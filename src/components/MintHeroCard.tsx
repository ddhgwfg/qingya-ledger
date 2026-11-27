import { formatMoney, roundMoney } from '../utils/format';

interface MintHeroCardProps {
  income: number;
  expense: number;
  balance: number;
  monthlyBudget: number | null;
  onEditBudget: () => void;
}

export function MintHeroCard({
  income,
  expense,
  balance,
  monthlyBudget,
  onEditBudget,
}: MintHeroCardProps) {
  const remainingBudget =
    monthlyBudget !== null ? roundMoney(monthlyBudget - expense) : null;
  const isOverBudget = remainingBudget !== null && remainingBudget < 0;
  const usedRatio =
    monthlyBudget && monthlyBudget > 0
      ? Math.min(100, Math.round((expense / monthlyBudget) * 100))
      : 0;

  return (
    <section
      aria-label="本月收支概览"
      className="relative overflow-hidden rounded-[22px] px-5 pt-4 pb-5 shadow-[0_6px_22px_rgba(52,145,118,0.09)] border border-white/80"
      style={{
        background:
          'linear-gradient(135deg, #EDF8F5 0%, #E1F3EE 52%, #D5EEE7 100%)',
      }}
    >
      {/* 原创清新植物远山插画（贴合截图右下角治愈绿植氛围） */}
      <svg
        viewBox="0 0 260 130"
        className="pointer-events-none select-none absolute right-0 bottom-0 w-[215px] h-[112px]"
        aria-hidden="true"
      >
        {/* 远山柔和剪影 */}
        <path
          d="M0 130 Q45 86 92 106 T185 88 T260 100 L260 130 Z"
          fill="#CBE7DF"
          opacity="0.65"
        />
        <path
          d="M55 130 Q112 72 168 98 T260 76 L260 130 Z"
          fill="#BDE0D6"
          opacity="0.7"
        />
        {/* 蒲公英与细草 */}
        <path
          d="M96 124 Q102 98 110 82"
          stroke="#5BA890"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="110" cy="80" r="2.2" fill="#46967E" />
        <path
          d="M110 80 L103 74 M110 80 L108 71 M110 80 L116 73 M110 80 L118 80"
          stroke="#46967E"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* 左侧深墨绿阔叶 */}
        <path
          d="M128 130 C122 108 130 88 144 82 C152 96 150 116 140 130 Z"
          fill="#2D6A5B"
          opacity="0.88"
        />
        <path
          d="M142 130 C138 112 146 98 156 92 C160 106 156 120 148 130 Z"
          fill="#4DA388"
          opacity="0.9"
        />
        {/* 仙人掌主茎 */}
        <path
          d="M174 130 L174 72 C174 61 190 61 190 72 L190 130 Z"
          fill="#55AE93"
        />
        <path
          d="M182 68 L182 126"
          stroke="#8AD0BA"
          strokeWidth="1.5"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
        {/* 右侧高枝仙人掌 */}
        <path
          d="M196 130 L196 42 C196 31 214 31 214 42 L214 130 Z"
          fill="#3E957C"
        />
        <path
          d="M205 40 L205 126"
          stroke="#7EC7B0"
          strokeWidth="1.5"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
        {/* 侧翼柔叶 */}
        <path
          d="M216 130 C215 96 232 68 250 56 C255 82 246 112 232 130 Z"
          fill="#68BCA2"
          opacity="0.92"
        />
        <path
          d="M234 130 C236 106 248 92 260 86 L260 130 Z"
          fill="#2D6A5B"
          opacity="0.82"
        />
        {/* 点缀清新小粉花 */}
        <g transform="translate(184 56)">
          <circle cx="0" cy="-4" r="3" fill="#F4B2A6" />
          <circle cx="3.8" cy="-1" r="3" fill="#F4B2A6" />
          <circle cx="2.4" cy="3.2" r="3" fill="#F4B2A6" />
          <circle cx="-2.4" cy="3.2" r="3" fill="#F4B2A6" />
          <circle cx="-3.8" cy="-1" r="3" fill="#F4B2A6" />
          <circle cx="0" cy="0" r="2" fill="#FFF3D6" />
        </g>
        <g transform="translate(154 88) scale(0.72)">
          <circle cx="0" cy="-4" r="3" fill="#F7C2B7" />
          <circle cx="3.8" cy="-1" r="3" fill="#F7C2B7" />
          <circle cx="2.4" cy="3.2" r="3" fill="#F7C2B7" />
          <circle cx="-2.4" cy="3.2" r="3" fill="#F7C2B7" />
          <circle cx="-3.8" cy="-1" r="3" fill="#F7C2B7" />
          <circle cx="0" cy="0" r="2" fill="#FFF5DA" />
        </g>
      </svg>

      {/* 顶部三列小指标 */}
      <div className="relative z-10 grid grid-cols-3 gap-2">
        <div>
          <div className="text-[12px] text-[#667D76]">本月收入</div>
          <div className="mt-0.5 text-[16px] font-semibold text-[#1D2D28] tabular-nums">
            {formatMoney(income)}
          </div>
        </div>
        <div>
          <div className="text-[12px] text-[#667D76]">本月结余</div>
          <div className="mt-0.5 text-[16px] font-semibold text-[#1D2D28] tabular-nums">
            {formatMoney(balance)}
          </div>
        </div>
        <button
          type="button"
          onClick={onEditBudget}
          className="text-left rounded-xl -m-1 p-1 hover:bg-white/45 active:scale-[0.98] transition cursor-pointer"
        >
          <div className="text-[12px] text-[#667D76]">剩余月预算</div>
          {remainingBudget === null ? (
            <div className="mt-0.5 text-[15px] font-medium text-[#2B6E5B]">
              点击设置
            </div>
          ) : (
            <div
              className={`mt-0.5 text-[16px] font-semibold tabular-nums ${
                isOverBudget ? 'text-[#D65047]' : 'text-[#1D2D28]'
              }`}
            >
              {isOverBudget
                ? `超支 ${formatMoney(Math.abs(remainingBudget))}`
                : formatMoney(remainingBudget)}
            </div>
          )}
        </button>
      </div>

      {/* 下半部：核心突出本月支出 */}
      <div className="relative z-10 mt-4">
        <div className="text-[12px] text-[#667D76]">本月支出(元)</div>
        <div className="mt-0.5 text-[34px] leading-[1.15] font-semibold tracking-tight text-[#3BA285] tabular-nums">
          {formatMoney(expense)}
        </div>
        {monthlyBudget !== null && monthlyBudget > 0 && (
          <div className="mt-2.5 max-w-[175px]">
            <div className="h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverBudget ? 'bg-[#DF6259]' : 'bg-[#45AC8E]'
                }`}
                style={{ width: `${usedRatio}%` }}
              />
            </div>
            <div className="mt-1 text-[11px] text-[#5D756E] tabular-nums">
              已用 {usedRatio}% · 预算 ¥{formatMoney(monthlyBudget)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
