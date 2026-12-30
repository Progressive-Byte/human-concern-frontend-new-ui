import { cleanAmountInput } from "@/utils/zakat";

const AmountField = ({ label, value, onChange }) => (
  <label className="block">
    <span className="text-[14px] font-semibold text-[#383838]">{label}</span>
    <span className="mt-2 flex items-center rounded-xl border border-[#E5E5E5] bg-white focus-within:border-[#055A46]">
      <span aria-hidden="true" className="pl-4 text-[15px] text-[#737373]">$</span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(cleanAmountInput(e.target.value))}
        placeholder="0.00"
        className="h-12 w-full min-w-0 rounded-xl bg-transparent px-2 text-[16px] text-[#383838] outline-none"
      />
    </span>
  </label>
);

export default AmountField;
