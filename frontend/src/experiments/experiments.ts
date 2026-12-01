import type { ModulationScheme } from '../types'
import type { PageId } from '../navigation'

export interface ExperimentPreset {
  scheme?: ModulationScheme
  snrDb?: number
  bitCount?: number
  targetBer?: number
}

export type ExperimentCategory =
  | 'DIGITAL_CARRIER'
  | 'BASEBAND_LINE'
  | 'PULSE_ANALOG'
  | 'PULSE_DIGITAL'
  | 'ERROR_CONTROL'

export interface ExperimentEquation {
  label: string
  formula: string
}

export interface ExperimentBlockDiagram {
  title: string
  imageSrc: string
  caption?: string
}

export interface Experiment {
  id: string
  number: number
  title: string
  category: ExperimentCategory
  courseCode: string
  courseTitle: string
  objective: string
  theory: string
  equations: ExperimentEquation[]
  blockDiagrams?: ExperimentBlockDiagram[]
  apparatus: string[]
  inputs: string[]
  procedure: string[]
  observation: string
  discussion: string
  conclusion: string
  /** Where "Run Simulation" sends the user, with the preset applied. */
  target: PageId
  preset: ExperimentPreset
}

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'exp1',
    number: 1,
    title: 'Amplitude Shift Keying (ASK) Modulation and Demodulation',
    category: 'DIGITAL_CARRIER',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To understand the principle of ASK modulation and demodulation; to generate and observe ASK modulated signals using the trainer kit and oscilloscope; to recover the original digital data from the demodulated ASK signal.',
    theory:
      'Amplitude Shift Keying (ASK) is a digital modulation technique in which the amplitude of a sinusoidal carrier signal is varied according to the digital data stream, while the carrier frequency and phase remain constant. In binary ASK (often On-Off Keying or OOK), logic 1 transmits the carrier with full amplitude Ac*cos(2*pi*fc*t), while logic 0 either suppresses the carrier completely (zero amplitude) or transmits at a substantially reduced level. At the receiver, demodulation can be performed asynchronously using a diode envelope detector and low-pass filter, or coherently using a synchronous multiplier followed by low-pass filtering and a threshold decision slicer.',
    equations: [
      { label: 'Carrier Signal', formula: 'c(t) = A_c \\cos(2\\pi f_c t)' },
      { label: 'ASK Output (OOK)', formula: 's_{ASK}(t) = m(t) \\cdot c(t) = \\begin{cases} A_c \\cos(2\\pi f_c t), & \\text{for bit } 1 \\\\ 0, & \\text{for bit } 0 \\end{cases}' },
      { label: 'Envelope Slicer Decision', formula: 'V_{env} = \\frac{1}{T_b} \\int_0^{T_b} |s(t)| dt, \\quad \\hat{b} = \\begin{cases} 1, & V_{env} > V_{th} \\\\ 0, & V_{env} \\le V_{th} \\end{cases}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 1.1: Block Diagram of ASK Modulator',
        imageSrc: '/lab_figures/lab1_fig/ask_bm.jpg',
        caption: 'Product modulator multiplying digital binary unipolar data with high-frequency sinusoidal carrier.',
      },
      {
        title: 'Figure 1.2: Block Diagram of Asynchronous ASK Demodulator',
        imageSrc: '/lab_figures/lab1_fig/ask_bdam.jpg',
        caption: 'Envelope detector, RC low-pass filter, and voltage comparator decision circuit.',
      },
    ],
    apparatus: [
      'DCS11 ASK Modulator Trainer Kit',
      'DCS12 ASK Demodulator Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'DC Power Supply (+12V, -12V, GND)',
      'BNC and Banana Patch Cords',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Input bitstream: [1 1 0 1 0 0 1 0 0 1]',
      'Carrier frequency: 10 Hz (scaled audio/simulation) / 100 kHz (hardware)',
      'Carrier amplitude: 1.0 V',
      'Channel: AWGN with variable SNR',
      'Detection threshold: 0.5 V',
    ],
    procedure: [
      'Power up the DCS11 ASK Modulator and DCS12 ASK Demodulator trainer kits using the regulated DC power supply.',
      'Configure the digital pattern generator on the DCS11 kit to output the test bit sequence [1 1 0 1 0 0 1 0 0 1].',
      'Provide the internal stable high-frequency sinusoidal carrier signal to the balanced product modulator.',
      'Connect Channel 1 of the oscilloscope to the input message square wave and Channel 2 to the ASK modulated output terminal.',
      'Observe full sinusoidal oscillations coinciding with logic 1 and zero amplitude flatlines during logic 0.',
      'Connect the modulated ASK signal to the input of the DCS12 Demodulator kit across the channel.',
      'Demodulate the signal using envelope rectification followed by the low-pass filter and voltage comparator.',
      'Connect oscilloscope probes to observe the demodulated binary output and verify synchronization and error-free recovery.',
    ],
    observation:
      'For the input bitstream [1 1 0 1 0 0 1 0 0 1], the ASK modulated waveform exhibits 10 Hz sinusoidal bursts during bit 1 and zero-level flatlines during bit 0. The envelope detector extracts the rectifying pulse envelope, and the threshold comparator faithfully recovers the square pulses identical to the transmitted bit sequence.',
    discussion:
      'ASK requires minimal circuit complexity and bandwidth compared to FSK and PSK, making it widely used in low-cost, low-power applications such as optical fiber communications and RFID tags. However, because information is conveyed purely in the amplitude envelope, ASK is highly vulnerable to channel noise, fading, and non-linearities compared to phase and frequency modulation schemes.',
    conclusion:
      'The experiment successfully demonstrated the working principle of ASK modulation and demodulation using both trainer kits and digital simulation, verifying carrier gating by binary data and envelope threshold recovery.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000, targetBer: 1e-3 },
  },
  {
    id: 'exp2',
    number: 2,
    title: 'Frequency Shift Keying (FSK) Modulation and Demodulation',
    category: 'DIGITAL_CARRIER',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To understand the principle of FSK modulation and demodulation; to generate and observe FSK modulated waveforms across mark and space frequencies; to recover original digital data using coherent correlation demodulation.',
    theory:
      'Frequency Shift Keying (FSK) is a digital frequency modulation scheme where the frequency of a constant-amplitude carrier shifts between two discrete values according to the binary input. A binary 1 is represented by a higher mark frequency f1, while a binary 0 is represented by a lower space frequency f0. Because the carrier amplitude remains constant, FSK offers significantly higher immunity to amplitude noise and fading than ASK. Demodulation is implemented using coherent matched filtering (correlating with f1 and f0 local carriers) or non-coherently using dual bandpass filters and envelope detectors.',
    equations: [
      { label: 'FSK Modulated Signal', formula: 's_{FSK}(t) = \\begin{cases} A_c \\cos(2\\pi f_1 t), & \\text{for bit } 1 \\text{ (Mark)} \\\\ A_c \\cos(2\\pi f_0 t), & \\text{for bit } 0 \\text{ (Space)} \\end{cases}' },
      { label: 'Correlation Receivers', formula: 'C_1 = \\int_0^{T_b} s(t) \\cos(2\\pi f_1 t) dt, \\quad C_0 = \\int_0^{T_b} s(t) \\cos(2\\pi f_0 t) dt' },
      { label: 'Detection Rule', formula: '\\hat{b} = \\begin{cases} 1, & C_1 > C_0 \\\\ 0, & C_0 \\ge C_1 \\end{cases}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 2.1: Block Diagram of FSK Modulator',
        imageSrc: '/lab_figures/lab2_fig/fsk_bm.jpg',
        caption: 'Frequency selector gating Mark frequency f1 for logic 1 and Space frequency f0 for logic 0.',
      },
      {
        title: 'Figure 2.2: Block Diagram of Asynchronous FSK Demodulator',
        imageSrc: '/lab_figures/lab2_fig/fsk_bdam.jpg',
        caption: 'Parallel band-pass filters tuned to f1 and f0, followed by envelope detectors and decision comparator.',
      },
    ],
    apparatus: [
      'DCS13 FSK Modulator Trainer Kit',
      'DCS14 FSK Demodulator Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'Power Supply Module',
      'BNC Probes & Jumpers',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Input bitstream: [1 1 0 1 0 0 1 0 0 1]',
      'Mark Frequency (f1): 10 Hz (scaled simulation) / 200 kHz (hardware)',
      'Space Frequency (f0): 5 Hz (scaled simulation) / 100 kHz (hardware)',
      'Carrier amplitude: 1.0 V',
      'Bit duration: 1.0 s',
    ],
    procedure: [
      'Turn on the DC power supply to energize the DCS13 FSK Modulator and DCS14 FSK Demodulator trainer kits.',
      'Configure the digital generator module to generate the binary pattern [1 1 0 1 0 0 1 0 0 1].',
      'Connect the binary stream to the FSK modulator which shifts between mark frequency f1 and space frequency f0.',
      'Connect Channel 1 (blue) of the oscilloscope to the input message square wave and Channel 2 (yellow) to the FSK output.',
      'Observe compressed sinusoidal cycles during bit 1 and stretched cycles during bit 0 with constant amplitude.',
      'Route the modulated FSK output across the communication channel to the DCS14 Demodulator input.',
      'Observe the demodulated digital output and verify bit synchronization, transition rounding, and propagation delay.',
    ],
    observation:
      'The FSK modulated waveform maintains a constant peak-to-peak amplitude throughout the entire transmission. During logic 1, cycles are compressed at frequency f1 (10 cycles/bit); during logic 0, cycles are stretched at frequency f0 (5 cycles/bit). The demodulator accurately distinguishes between the two frequencies and reconstructs the bitstream.',
    discussion:
      'FSK is inherently resilient against non-linear amplification and amplitude fading because data is carried entirely in the frequency axis. This makes it ideal for voice-band modems (e.g. Bell 103 standard), caller ID signaling, low-frequency telemetry, and industrial supervisory systems.',
    conclusion:
      'The experiment verified the operational principles of FSK modulation and coherent demodulation, highlighting its constant envelope property and superior noise immunity over ASK.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000, targetBer: 1e-3 },
  },
  {
    id: 'exp3',
    number: 3,
    title: 'Line Coding Techniques',
    category: 'BASEBAND_LINE',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To study the fundamental principles of baseband digital transmission; to generate and analyze Unipolar NRZ, Polar NRZ, Bipolar RZ, Manchester, and Alternate Mark Inversion (AMI) waveforms on an oscilloscope; to evaluate their DC components and synchronization capabilities.',
    theory:
      'Line coding converts binary sequences into discrete time-continuous voltage pulses for baseband transmission over copper cables or optical fibers. Important criteria include DC component elimination (to pass through AC coupling transformers), self-clocking synchronization capability (guaranteed transitions during long strings of 0s or 1s), bandwidth efficiency, and error detection. Unipolar NRZ maps 1 to +V and 0 to 0V (has DC bias). Polar NRZ maps 1 to +V and 0 to -V (symmetric, higher noise margin). Bipolar RZ returns to 0V in the second half of each bit interval. Manchester encoding ensures a transition at the center of every bit (0: High-to-Low, 1: Low-to-High), making clock recovery trivial. Alternate Mark Inversion (AMI) alternates the polarity of successive 1s between +V and -V while representing 0 as 0V, completely eliminating DC bias.',
    equations: [
      { label: 'Unipolar NRZ', formula: 's(t) = \\begin{cases} +V, & \\text{bit } 1 \\\\ 0, & \\text{bit } 0 \\end{cases}' },
      { label: 'Polar NRZ', formula: 's(t) = \\begin{cases} +V, & \\text{bit } 1 \\\\ -V, & \\text{bit } 0 \\end{cases}' },
      { label: 'Bipolar RZ', formula: 's(t) = \\begin{cases} \\pm V, & 0 \\le t < T_b/2 \\\\ 0, & T_b/2 \\le t < T_b \\end{cases}' },
      { label: 'Manchester', formula: 's(t) = \\begin{cases} -V \\to +V, & \\text{bit } 1 \\\\ +V \\to -V, & \\text{bit } 0 \\end{cases}' },
      { label: 'AMI', formula: 's(t) = \\begin{cases} \\pm V \\text{ (alternating)}, & \\text{bit } 1 \\\\ 0, & \\text{bit } 0 \\end{cases}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 3.1: Line Coding Waveforms and Signaling Formats',
        imageSrc: '/lab_figures/lab3_fig/gr.jpg',
        caption: 'Baseband digital line coding representations: Unipolar NRZ, Polar NRZ, Bipolar RZ, Manchester, and AMI.',
      },
    ],
    apparatus: [
      'DCS1 Line Code Encoder Trainer Kit',
      'DCS2 Line Code Decoder Trainer Kit',
      'Digital Storage Oscilloscope',
      'Pulse / Function Generator',
      'Connecting Wires',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Test Sequence: [0 0 1 1 0 0 1 0 0 0 1 0]',
      'Clock Frequencies: 1 kHz, 2 kHz, 5 kHz, 8 kHz',
      'Signal Amplitude: 5.0 V logic / ±5.0 V bipolar',
      'Duty Cycle: 50% for RZ',
    ],
    procedure: [
      'Set up the DCS1 Line Code Encoder and DCS2 Line Code Decoder trainer kits with DC power.',
      'Inject the binary test sequence [0 0 1 1 0 0 1 0 0 0 1 0] into the encoder data port.',
      'Connect oscilloscope probes to observe Unipolar NRZ across 1 kHz, 2 kHz, 5 kHz, and 8 kHz clock frequencies.',
      'Observe Polar NRZ and observe the bipolar symmetric voltage swing between +V and -V.',
      'Observe Manchester encoding at 5 kHz and inspect the guaranteed mid-bit clock transitions.',
      'Observe AMI encoding and verify the alternating polarity on consecutive binary 1s.',
      'Feed the encoded signal into the DCS2 Decoder module and observe the decoded reconstructed bit sequence.',
      'Increase data rate from 1 kHz to 8 kHz and observe high-frequency edge rounding caused by channel bandwidth limits.',
    ],
    observation:
      'Unipolar NRZ produces a constant DC level during long runs of identical bits. Polar NRZ improves noise margin by doubling the constellation distance. Manchester displays a transition in the exact center of every single bit, ensuring continuous clock synchronization. AMI alternates successive logic 1 pulses between positive and negative voltages, successfully maintaining zero net DC bias.',
    discussion:
      'Manchester coding is standard in 10BASE-T Ethernet because its guaranteed mid-bit transitions eliminate clock drift, at the cost of doubling the required transmission bandwidth. AMI is utilized in T1/E1 telecommunication carrier systems because its zero DC component permits transformer coupling and provides single-error detection through bipolar violation monitoring.',
    conclusion:
      'Successfully characterized the five primary baseband line codes, demonstrating the fundamental trade-offs between spectral efficiency, DC bias, and synchronization reliability.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000, targetBer: 1e-3 },
  },
  {
    id: 'exp4',
    number: 4,
    title: 'Pulse Amplitude Modulation (PAM) and Demodulation',
    category: 'PULSE_ANALOG',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To generate and observe Pulse Amplitude Modulation (PAM) signals in Natural and Flat-Top sampling modes; to verify the Nyquist-Shannon sampling theorem; to recover the continuous message signal using an active low-pass reconstruction filter.',
    theory:
      'Pulse Amplitude Modulation (PAM) is an analog pulse modulation technique where the amplitudes of regularly spaced rectangular pulses are varied in proportion to the instantaneous amplitude of a continuous-time message signal m(t). In Natural PAM, the tops of the sampling pulses track the analog message envelope during the pulse width tau. In Flat-Top PAM, a sample-and-hold circuit clamps the pulse amplitude to the value sampled at the pulse arrival instant. According to the Nyquist theorem, the sampling frequency fp must satisfy fp >= 2*fm to prevent spectral aliasing. Demodulation is accomplished by passing the PAM pulse train through a low-pass filter whose cutoff frequency lies between fm and (fp - fm).',
    equations: [
      { label: 'Analog Message', formula: 'm(t) = A_m \\sin(2\\pi f_m t)' },
      { label: 'Pulse Carrier Train', formula: 'p(t) = \\sum_{k=-\\infty}^{\\infty} \\text{rect}\\left(\\frac{t - k T_p}{\\tau}\\right)' },
      { label: 'Natural PAM', formula: 's_{PAM}(t) = m(t) \\cdot p(t)' },
      { label: 'Nyquist Criterion', formula: 'f_p \\ge 2 f_m \\implies f_p \\ge 1920 \\text{ Hz for } f_m = 960 \\text{ Hz}' },
      { label: 'Filter Cutoff', formula: 'f_m < f_{\\text{cutoff}} < f_p - f_m' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 4.1: Block Diagram of Pulse Amplitude Modulation (PAM)',
        imageSrc: '/lab_figures/lab4_fig/exp04/pambd.png',
        caption: 'Analog message sampled by periodic pulse train switch generating natural and flat-top PAM signals.',
      },
    ],
    apparatus: [
      'DCL-08 PAM-PWM-PPM Modulation Demodulation Kit',
      'Dual-Channel Digital Storage Oscilloscope',
      'Function Generator (Audio range)',
      'DC Power Supply',
      'Connecting Wires',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Signal: 960 Hz sinusoidal waveform, 1.0 V amplitude',
      'Sampling Clock: 15.36 kHz pulse train (~16x message frequency)',
      'Pulse Duty Cycle: 0.35 (35% on, 65% off)',
      'Reconstruction Filter: 6th-order Butterworth Low-Pass Filter',
    ],
    procedure: [
      'Turn on the DCL-08 PAM-PWM-PPM Modulation Demodulation Kit.',
      'Configure the analog message generator to produce a sine wave at frequency fm = 960 Hz.',
      'Select the internal sampling pulse frequency fp = 15.36 kHz (well above the Nyquist rate 2*fm = 1920 Hz).',
      'Connect Channel 1 (cyan) of the oscilloscope to the input sine wave and Channel 2 (yellow) to the PAM modulator output.',
      'Observe natural PAM pulses tracking the message envelope with positive and negative pulse swings.',
      'Feed the PAM output into the built-in low-pass reconstruction filter on the kit.',
      'Connect Channel 2 of the oscilloscope to the filter output and compare the reconstructed sine wave with the original message.',
      'Examine the phase delay resulting from filter group delay and verify error-free envelope recovery.',
    ],
    observation:
      'With fp = 15.36 kHz (16x fm), the PAM output consists of dense rectangular pulses whose amplitudes continuously trace the sinusoidal message. Demodulation via the low-pass filter completely removes the 15.36 kHz pulse carrier harmonics, producing a clean recovered 954 Hz sine wave with 1.68 Vp-p amplitude and slight group delay.',
    discussion:
      'PAM represents the bridge between continuous-time analog signals and discrete-time digital processing. While rarely transmitted over long distances due to noise sensitivity, PAM is the essential first step in Pulse Code Modulation (PCM) systems, where PAM samples are quantized and encoded into digital bitstreams.',
    conclusion:
      'The experiment confirmed the validity of the Nyquist-Shannon sampling theorem and demonstrated successful generation and low-pass filter reconstruction of PAM signals.',
    target: 'simulator',
    preset: { scheme: 'QPSK', snrDb: 20, targetBer: 1e-3 },
  },
  {
    id: 'exp5',
    number: 5,
    title: 'Pulse Width Modulation (PWM) and Demodulation',
    category: 'PULSE_ANALOG',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To generate and observe Pulse Width Modulation (PWM / PDM) signals using a comparator and sawtooth carrier; to analyze pulse width variations with modulating voltage; to reconstruct the original message signal using a low-pass integrator filter.',
    theory:
      'Pulse Width Modulation (PWM), also known as Pulse Duration Modulation (PDM), is an analog pulse modulation technique where the width (duration) of constant-amplitude pulses is varied in direct proportion to the instantaneous amplitude of the message signal m(t). In the modulator, the continuous message signal is compared against a high-frequency linear ramp (sawtooth or triangular) waveform using an operational voltage comparator. When the message exceeds the sawtooth carrier, the comparator outputs High (+V); when it falls below, the comparator outputs Low (0V). Consequently, the pulse duty cycle varies proportionally to the message voltage. Demodulation is performed by an integrator or low-pass filter that averages the pulse duty cycle over time.',
    equations: [
      { label: 'Message Signal', formula: 'm(t) = A_m \\sin(2\\pi f_m t)' },
      { label: 'Sawtooth Carrier', formula: 'c(t) = 2 \\left( \\frac{t}{T_c} - \\left\\lfloor \\frac{t}{T_c} \\right\\rfloor \\right) - 1' },
      { label: 'PWM Output', formula: 's_{PWM}(t) = \\begin{cases} +V_{sat}, & m(t) \\ge c(t) \\\\ 0, & m(t) < c(t) \\end{cases}' },
      { label: 'Pulse Width Variation', formula: '\\tau(t) = \\tau_0 \\left[ 1 + k_{pwm} \\cdot m(t) \\right]' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 5.1: Block Diagram of Pulse Width Modulation (PWM)',
        imageSrc: '/lab_figures/lab4_fig/exp05/pwmbd.png',
        caption: 'Level comparator slicing analog modulating signal against a linear periodic sawtooth ramp carrier.',
      },
      {
        title: 'Figure 5.2: PWM Modulator Schematic Scheme',
        imageSrc: '/lab_figures/lab4_fig/exp05/pwmbm.png',
        caption: 'Operational amplifier circuit producing pulse duration directly proportional to instantaneous message voltage.',
      },
    ],
    apparatus: [
      'DCL-08 PAM-PWM-PPM Modulation Demodulation Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'Signal Generator',
      'DC Power Supply',
      'Patch Leads',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Signal: 960 Hz sine wave, 1.0 V amplitude',
      'Sawtooth Carrier: 10 kHz linear ramp, 2.0 Vp-p',
      'PWM Pulse Amplitude: 5.0 V',
      'Filter: 6th-order Low-Pass Filter with 2 kHz cutoff',
    ],
    procedure: [
      'Power up the DCL-08 trainer board with regulated DC power.',
      'Set the signal generator to provide an analog sine wave at fm = 960 Hz.',
      'Activate the internal high-frequency sawtooth carrier generator (fc = 10 kHz).',
      'Connect the message and sawtooth carrier to the voltage comparator inputs.',
      'Connect Channel 1 of the oscilloscope to the message and Channel 2 to the PWM output.',
      'Observe that maximum pulse width coincides with positive message peaks, and minimum width occurs at negative troughs.',
      'Connect the PWM output to the low-pass filter / integrator demodulator stage.',
      'Monitor the demodulated waveform on Channel 2 and evaluate linearity and distortion.',
    ],
    observation:
      'The PWM waveform maintains a constant frequency and constant amplitude of 5.0 V. The pulse duration widens up to 85% duty cycle during positive message peaks and narrows down to 15% during negative peaks. Passing the signal through the low-pass filter averages the area under the pulses, cleanly recovering the 960 Hz sinusoidal message.',
    discussion:
      'Because PWM pulses switch rapidly between fully ON and fully OFF states with no intermediate levels, power dissipation in switching transistors is extremely low. This property makes PWM the dominant modulation scheme in Class-D audio amplifiers, DC-DC buck/boost converters, and electric motor speed controllers.',
    conclusion:
      'Demonstrated the generation of PWM using comparator-based ramp slicing and verified that low-pass filtering effectively reconstructs the modulating signal with high linearity.',
    target: 'simulator',
    preset: { scheme: 'QPSK', snrDb: 20, targetBer: 1e-3 },
  },
  {
    id: 'exp6',
    number: 6,
    title: 'Pulse Position Modulation (PPM) and Demodulation',
    category: 'PULSE_ANALOG',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To generate and observe Pulse Position Modulation (PPM) signals; to examine pulse time-displacement proportional to message voltage; to reconstruct the original message using pulse regeneration and low-pass filtering.',
    theory:
      'Pulse Position Modulation (PPM) is an analog pulse modulation technique in which the time position of a constant-amplitude, constant-width pulse is shifted within each sampling interval in proportion to the instantaneous amplitude of the message signal m(t). PPM is generated by passing a PWM signal through a differentiator followed by a monostable multivibrator, triggering a narrow pulse at each trailing edge of the PWM waveform. Because both pulse amplitude and width are constant, PPM offers superior power efficiency and noise immunity over PAM and PWM. Demodulation requires converting PPM back into PWM using an SR flip-flop synchronized with the clock, followed by low-pass filtering.',
    equations: [
      { label: 'Message Signal', formula: 'm(t) = A_m \\sin(2\\pi f_m t)' },
      { label: 'Position Shift', formula: '\\Delta \\tau(t) = k_{ppm} \\cdot m(t)' },
      { label: 'Pulse Arrival Timing', formula: 't_k = k T_s + \\tau_0 + k_{ppm} \\cdot m(k T_s)' },
      { label: 'Max Allowable Shift', formula: '\\Delta \\tau_{max} \\le \\frac{T_s - \\tau_{pulse}}{2}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 6.1: Block Diagram of Pulse Position Modulator',
        imageSrc: '/lab_figures/lab4_fig/exp06/ppmm.png',
        caption: 'PWM waveform passed through an RC differentiator and positive-edge clipper to yield position-displaced pulses.',
      },
      {
        title: 'Figure 6.2: Block Diagram of Pulse Position Demodulator',
        imageSrc: '/lab_figures/lab4_fig/exp06/ppmdm.png',
        caption: 'SR flip-flop regenerating PWM from PPM pulses followed by Butterworth low-pass filter recovery.',
      },
    ],
    apparatus: [
      'DCL-08 PAM-PWM-PPM Modulation Demodulation Kit',
      'Dual-Channel Digital Storage Oscilloscope',
      'Signal Generator',
      'Regulated DC Power Supply',
      'Probes and Cables',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Signal: 959 Hz sine wave, 1.0 V amplitude',
      'Pulse Clock Rate: 5.0 kHz / 162.3 kHz reference',
      'Modulation Sensitivity (k_ppm): 0.35',
      'Pulse Width: 30 microseconds',
    ],
    procedure: [
      'Interconnect the DCL-08 PAM-PWM-PPM trainer kit with DC power rails.',
      'Input a clean sinusoidal message signal (fm = 959 Hz) into the PPM modulator section.',
      'The kit generates a PWM signal and routes it through an internal edge-triggering differentiator to produce narrow position-modulated pulses.',
      'Connect Channel 1 (yellow) of the oscilloscope to the input message and Channel 2 (cyan) to the PPM output.',
      'Observe that pulses arrive earlier than reference during positive message half-cycles and later during negative half-cycles.',
      'Route the PPM pulse train into the PPM demodulator block.',
      'Observe the pulse-to-PWM converter and subsequent low-pass filter output on the oscilloscope to verify message reconstruction.',
    ],
    observation:
      'The PPM output consists of narrow pulse spikes of uniform height and width. During positive message swings, pulses advance in time; during negative swings, pulses are delayed relative to the sampling clock. The low-pass filter recovers the sinusoidal waveform at 776 Hz with minor peak flattening attributable to simple RC filter group delay.',
    discussion:
      'PPM transmits constant-energy pulses, making it optimal for optical wireless communications (Free-Space Optics - FSO) and deep-space telemetry where photodetectors sense photon arrival times rather than pulse amplitude or width.',
    conclusion:
      'Successfully generated and demodulated PPM signals, proving that analog information can be entirely preserved in the relative timing of pulses.',
    target: 'simulator',
    preset: { scheme: 'QPSK', snrDb: 20, targetBer: 1e-3 },
  },
  {
    id: 'exp7',
    number: 7,
    title: 'Simulation Based Experimental Study of Pulse Code Modulation (PCM) and Demodulation',
    category: 'PULSE_DIGITAL',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To implement and analyze the three fundamental stages of PCM: Sampling, Quantization, and Binary Encoding; to examine 8-bit uniform quantization and quantization noise; to recover the continuous message signal using digital-to-analog conversion and reconstruction filtering.',
    theory:
      'Pulse Code Modulation (PCM) is the standard digital representation of analog signals. Unlike PAM/PWM/PPM which are pulse-analog, PCM converts samples into discrete binary codewords. The process consists of: (1) Sampling: capturing instantaneous values at sampling frequency fs >= 2*fm (Nyquist rate); (2) Quantization: approximating continuous sample amplitudes to the nearest of L = 2^n discrete levels, introducing a bounded quantization error |e_q| <= delta/2; (3) Encoding: mapping each quantized index into an n-bit binary codeword transmitted serially. The theoretical Signal-to-Quantization-Noise Ratio (SQNR) is given by SQNR = 6.02*n + 1.76 dB, improving by ~6 dB for every additional bit of resolution. This standard (8 kHz sampling, 8 bits/sample, 64 kbps) forms the basis of ITU-T G.711 telephony worldwide.',
    equations: [
      { label: 'Quantization Levels', formula: 'L = 2^n \\quad (L = 256 \\text{ for } n = 8)' },
      { label: 'Uniform Step Size', formula: '\\delta = \\frac{2 A_m}{L} = \\frac{2(1.0)}{256} \\approx 7.8 \\text{ mV}' },
      { label: 'Max Quantization Error', formula: '|e_q| \\le \\frac{\\delta}{2} = \\frac{A_m}{L} \\approx 3.9 \\text{ mV}' },
      { label: 'Bit Rate', formula: 'R_b = n \\cdot f_s = 8 \\times 8000 = 64 \\text{ kbps}' },
      { label: 'Theoretical SQNR', formula: '\\text{SQNR} \\approx 6.02 n + 1.76 \\text{ dB} \\approx 49.92 \\text{ dB}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 7.1: Block Diagram of Pulse Code Modulation (PCM) System',
        imageSrc: '/lab_figures/lab5_fig/exp7/pcm_bd.jpg',
        caption: 'Low-pass anti-aliasing filter, Nyquist sampler, 8-bit uniform quantizer, and binary parallel-to-serial encoder.',
      },
    ],
    apparatus: [
      'Digital Telephony / PCM Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'Signal Generator',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Signal: 1000 Hz sine wave, 1.0 V amplitude',
      'Sampling Frequency: 8000 Hz (~8x message frequency)',
      'Resolution: 8 bits per sample (256 discrete levels)',
      'Quantizer: Mid-tread uniform quantizer',
      'Reconstruction Filter: 6th-order Butterworth Low-Pass Filter',
    ],
    procedure: [
      'Define the analog message signal m(t) = Am*sin(2*pi*fm*t) in the simulation workbench.',
      'Sample the analog signal at fs = 8000 Hz, satisfying the Nyquist criterion (fs >= 2*fm).',
      'Configure the 8-bit uniform quantizer, yielding L = 256 levels and step size delta = 7.8 mV.',
      'Map each sample to its nearest quantized discrete level and compute the quantization index.',
      'Encode decimal indices into 8-bit binary codewords (MSB first) and serialize into a continuous NRZ bitstream.',
      'Demodulate the bitstream by grouping bits into 8-bit words and decoding back into quantized voltages.',
      'Interpolate the decoded samples to produce the DAC staircase waveform.',
      'Pass the staircase through the 6th-order Butterworth low-pass filter to reconstruct the analog sine wave.',
      'Inspect the four subplots: Message & Samples, Quantized Staircase, PCM Bitstream, and Demodulated vs Original.',
    ],
    observation:
      'With n = 8 bits, 256 quantization levels span the [-1.0V, +1.0V] range with a fine step of 7.8 mV. Quantization error is practically imperceptible to the naked eye. The decoded staircase waveform is smoothed by the Butterworth filter into a clean 1000 Hz sine wave with high fidelity, achieving an SQNR of ~50 dB.',
    discussion:
      'PCM provides unmatched noise immunity because regenerative repeaters along transmission links only need to detect binary 1s and 0s, discarding accumulated channel noise. This experiment reproduces the exact parameters of ITU-T G.711 (8 kHz sampling, 8 bits/sample = 64 kbps), the international standard for digital PSTN and VoIP telephony.',
    conclusion:
      'Validated the complete PCM chain (sampling, 8-bit uniform quantization, encoding, DAC reconstruction, and low-pass filtering), verifying the 6.02*n + 1.76 dB SQNR rule and G.711 telecommunication principles.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 15, bitCount: 2000, targetBer: 1e-4 },
  },
  {
    id: 'exp8',
    number: 8,
    title: 'Simulation Based Experimental Study of Delta Modulation (DM) and Demodulation',
    category: 'PULSE_DIGITAL',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To generate and analyze Delta Modulation (DM) signals; to evaluate 1-bit differential encoding; to identify and quantify Slope Overload Distortion and Granular Noise; to reconstruct the message using an accumulator and low-pass filter.',
    theory:
      'Delta Modulation (DM) is a simplified 1-bit differential PCM scheme. Rather than transmitting the absolute amplitude using n-bit codewords, DM transmits only 1 bit per sample indicating whether the message is increasing (bit 1, step +delta) or decreasing (bit 0, step -delta). The transmitter uses a 1-bit comparator in a feedback loop with an accumulator to generate a tracking staircase approximation. At the receiver, an identical accumulator integrates the bits to reproduce the staircase, which is then smoothed by a low-pass filter. DM suffers from two fundamental distortion mechanisms: (1) Slope Overload Distortion, occurring when the signal rate of change exceeds the maximum staircase tracking rate (delta * fs < |dm/dt|max); (2) Granular Noise, occurring when the signal is nearly flat and the staircase hunts back and forth by +/- delta. This trade-off is resolved in practice by Adaptive Delta Modulation (ADM).',
    equations: [
      { label: 'Staircase Update', formula: '\\hat{m}(k T_s) = \\hat{m}((k-1) T_s) + \\delta \\cdot [2 b(k) - 1]' },
      { label: 'Slope Overload Condition', formula: '\\delta \\cdot f_s < \\left| \\frac{d m(t)}{dt} \\right|_{max} = 2\\pi f_m A_m' },
      { label: 'Granular Noise Limit', formula: '|e_{granular}| \\le \\delta' },
      { label: 'Reconstructed Output', formula: 'm_{rec}(t) = \\text{LPF}\\left\\{ \\sum_k \\delta \\cdot [2 b(k) - 1] \\right\\}' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 8.1: Block Diagram of Delta Modulator (Transmitter)',
        imageSrc: '/lab_figures/lab5_fig/exp8/dmm.jpg',
        caption: 'Subtractor calculating error e(t) = m(t) - mq(t), 1-bit sign quantizer, and feedback accumulator.',
      },
      {
        title: 'Figure 8.2: Block Diagram of Delta Demodulator (Receiver)',
        imageSrc: '/lab_figures/lab5_fig/exp8/dmd.jpg',
        caption: 'Receiver accumulator integrating ±Δ step pulses followed by low-pass smoothing reconstruction filter.',
      },
    ],
    apparatus: [
      'Delta Modulation Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'Audio Signal Generator',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Signal: 959 Hz sine wave, 1.0 V amplitude',
      'Sampling Frequency: 32 kHz (oversampling fs >> 2*fm)',
      'Step Size (delta): 0.05 V (adjustable 0.01 V to 0.2 V)',
      'Maximum Signal Slope: 2*pi*959*1.0 = 6025.5 V/s',
      'Tracker Slope (delta*fs): 0.05 * 32000 = 1600 V/s (Slope Overload occurs)',
    ],
    procedure: [
      'Configure the analog message generator to output a sine wave at fm = 959 Hz and Am = 1.0 V.',
      'Select an oversampling clock frequency fs = 32 kHz and initial step size delta = 0.05 V.',
      'Initialize the feedback accumulator and compare the current sample against the staircase approximation.',
      'Output bit 1 if message >= staircase and increment staircase by delta; output bit 0 and decrement by delta otherwise.',
      'Observe the delta bitstream and the tracking staircase approximation on the oscilloscope.',
      'Reconstruct the analog signal by feeding the bitstream into an accumulator followed by a 6th-order Butterworth LPF.',
      'Identify slope overload on steep zero-crossings where the staircase cannot keep up with the sine wave.',
      'Identify granular noise at signal peaks where the staircase oscillates around the flat peak.',
    ],
    observation:
      'With delta = 0.05 V and fs = 32 kHz, the maximum tracker slope is 1600 V/s, which is lower than the message peak slope of 6025 V/s. As a result, pronounced slope overload distortion occurs during steep transitions, reducing the peak recovered amplitude to ~0.35 V. Granular noise is visible near the zero-crossings as +/- delta hunting.',
    discussion:
      'DM drastically simplifies hardware by requiring only a 1-bit comparator and a simple RC integrator, eliminating complex multibit ADCs. However, the fixed step size forces an unavoidable compromise between slope overload and granular noise. Adaptive Delta Modulation (ADM) solves this by dynamically expanding delta during rapid changes and shrinking delta during flat intervals.',
    conclusion:
      'Successfully simulated and evaluated Delta Modulation, demonstrating the physical mechanisms of slope overload and granular noise and establishing the criteria for optimal step size selection.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000, targetBer: 1e-3 },
  },
  {
    id: 'exp9',
    number: 9,
    title: 'Gaussian Minimum Shift Keying (GMSK) Modulation and Demodulation',
    category: 'DIGITAL_CARRIER',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To study Gaussian Minimum Shift Keying (GMSK); to implement Gaussian pulse shaping with BT = 0.3; to observe the continuous phase trajectory and constant RF envelope; to evaluate differential phase demodulation.',
    theory:
      'Gaussian Minimum Shift Keying (GMSK) is a continuous-phase frequency shift keying (CPFSK) modulation scheme widely used in GSM cellular networks. Standard MSK uses a minimum modulation index h = 0.5 to achieve orthogonality between binary mark and space frequencies. To reduce high-frequency spectral sidelobes and adjacent channel interference (ACI), GMSK passes the rectangular binary data through a Gaussian pre-modulation low-pass filter with bandwidth-time product BT = 0.3 before frequency modulation. The Gaussian filter rounds abrupt phase transitions while maintaining a strictly constant envelope, allowing power-efficient non-linear Class-C power amplifiers to be used without spectral regrowth.',
    equations: [
      { label: 'Gaussian Filter Response', formula: 'h(t) = \\frac{1}{\\sqrt{2\\pi}\\sigma} e^{-\\frac{t^2}{2\\sigma^2}}, \\quad \\sigma = \\frac{\\sqrt{\\ln 2}}{2\\pi B}' },
      { label: 'Bandwidth-Time Product', formula: 'BT = B \\cdot T_b = 0.3 \\quad (\\text{Standard GSM specification})' },
      { label: 'Modulation Index', formula: 'h = \\Delta f \\cdot T_b = 0.5' },
      { label: 'Transmitted GMSK Wave', formula: 's(t) = A_c \\cos\\left(2\\pi f_c t + \\phi(t)\\right), \\quad \\phi(t) = \\pi h \\int_{-\\infty}^t g(\\tau) d\\tau' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 9.1: Block Diagram of GMSK Modulator (Transmitter)',
        imageSrc: '/lab_figures/lab6_fig/exp9/modulation.png',
        caption: 'NRZ data stream shaped by pre-modulation Gaussian low-pass filter (BT=0.3) driving CPFSK frequency modulator (h=0.5).',
      },
      {
        title: 'Figure 9.2: Block Diagram of GMSK Demodulator (Receiver)',
        imageSrc: '/lab_figures/lab6_fig/exp9/demod.png',
        caption: 'Coherent quadrature I/Q downconversion or differential phase detector recovering original data stream.',
      },
    ],
    apparatus: [
      'DCS51 GMSK Modulator & Demodulator Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'PRBS Data Generator',
      'RF Spectrum Analyzer',
      'Connecting Cables',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Input bitstream: 50-bit PRBS / user data',
      'Bandwidth-Time Product (BT): 0.3',
      'Samples per symbol: 16',
      'Modulation index: h = 0.5',
    ],
    procedure: [
      'Power up the DCS51 GMSK trainer kit with regulated DC power.',
      'Feed the pseudorandom binary sequence (PRBS) into the data input of the GMSK modulator.',
      'The modulator routes binary pulses through the Gaussian pre-filter (BT = 0.3) to smooth rectangular edges.',
      'Apply the shaped pulses to the CPFSK modulator to generate the constant-envelope GMSK RF carrier.',
      'Connect Channel 1 of the oscilloscope to the binary data and Channel 2 to the GMSK RF modulated output.',
      'Verify on the oscilloscope that the GMSK signal exhibits a strictly constant envelope and smooth phase transitions.',
      'Connect the modulated output to the DCS51 demodulator port and perform differential phase detection.',
      'Observe the recovered binary bitstream on the oscilloscope and verify zero bit errors.',
    ],
    observation:
      'The GMSK modulated waveform displays a strictly constant envelope with continuous, smooth frequency changes between symbols. The Gaussian pre-filter rounds off sharp rectangular phase corners, compressing the spectral sidelobes. Differential phase demodulation reliably reconstructs the binary sequence.',
    discussion:
      'GMSK represents the premier physical-layer modulation for 2G GSM cellular networks and Bluetooth 1.0. Its constant-envelope property allows mobile handsets to use saturated Class-C RF power amplifiers, maximizing battery life while the BT = 0.3 Gaussian pulse shaping prevents interference into adjacent cellular channels.',
    conclusion:
      'Verified the principles of GMSK modulation and differential demodulation, demonstrating how Gaussian pulse shaping achieves superior spectral containment without sacrificing constant envelope power efficiency.',
    target: 'modlab',
    preset: { scheme: 'QPSK', snrDb: 18, bitCount: 2000, targetBer: 1e-4 },
  },
  {
    id: 'exp10',
    number: 10,
    title: 'Experimental Study of BCH Encoder and Decoder',
    category: 'ERROR_CONTROL',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    objective:
      'To study the principles of cyclic error-correcting codes; to construct a (15, 7, t=2) BCH code over Galois Field GF(2^4); to encode 7-bit message words using polynomial division; to verify 2-bit random error detection and correction via syndrome decoding.',
    theory:
      'Bose-Chaudhuri-Hocquenghem (BCH) codes are a powerful class of cyclic error-correcting codes widely used in satellite links, SSD storage, and wireless communications. A binary BCH code is specified as (n, k, t), where n = 2^m - 1 is codeword length, k is message length, and t is the maximum number of correctable bit errors. In systematic encoding, a k-bit message polynomial m(x) is multiplied by x^(n-k) and divided by the generator polynomial g(x); the remainder r(x) forms the parity bits: c(x) = m(x)*x^(n-k) + r(x). At the receiver, the syndrome s(x) is computed by dividing the received polynomial by g(x). A non-zero syndrome signals channel errors, and algebraic syndrome decoding locates and corrects up to t erroneous bit positions.',
    equations: [
      { label: 'Codeword Length', formula: 'n = 2^m - 1 \\quad (n = 15 \\text{ for } m = 4)' },
      { label: 'Systematic Codeword', formula: 'c(x) = m(x) \\cdot x^{n-k} + r(x)' },
      { label: 'Parity Remainder', formula: 'r(x) = \\left[ m(x) \\cdot x^{n-k} \\right] \\bmod g(x)' },
      { label: 'Generator Polynomial', formula: 'g(x) = x^8 + x^7 + x^6 + x^4 + 1' },
      { label: 'Syndrome Polynomial', formula: 's(x) = r_{rx}(x) \\bmod g(x)' },
    ],
    blockDiagrams: [
      {
        title: 'Figure 10.1: Block Diagram of BCH Error-Control Coding System',
        imageSrc: '/lab_figures/lab6_fig/exp10/bch_bd.png',
        caption: 'BCH(15,7,t=2) cyclic encoder over GF(2^4), noisy BSC channel, syndrome calculator S1 & S3, and Berlekamp-Massey error-locator decoder.',
      },
    ],
    apparatus: [
      'Digital Channel Coding / BCH Trainer Kit',
      'Dual-Trace Digital Storage Oscilloscope',
      'Logic Pattern Generator',
      'MATLAB 2024b Simulation Environment',
    ],
    inputs: [
      'Message Bits (k=7): [1 0 1 1 0 0 1]',
      'Codeword Length (n): 15 bits',
      'Generator Polynomial: g(x) = x^8 + x^7 + x^6 + x^4 + 1',
      'Error Injection: 1 or 2 bit flips at arbitrary positions',
    ],
    procedure: [
      'Define a 7-bit message sequence m = [1 0 1 1 0 0 1].',
      'Compute the 8-bit parity remainder by modulo-2 polynomial division using the generator polynomial g(x).',
      'Construct the 15-bit systematic codeword by appending parity bits to the shifted message.',
      'Inject 1 or 2 random bit errors into the transmitted codeword to simulate noisy channel corruption.',
      'Calculate the syndrome polynomial at the receiver by dividing the received codeword by g(x).',
      'Confirm that the syndrome is non-zero, identifying the presence of transmission errors.',
      'Execute the algebraic error-location algorithm to identify the exact error positions.',
      'Flip the corrupted bits to restore the original codeword and extract the corrected 7-bit message.',
    ],
    observation:
      'When 1 or 2 bits in the 15-bit codeword are corrupted by channel noise, the syndrome polynomial immediately flags the error. The decoder calculates the error locator polynomial, pinpoints the corrupted bit indices (e.g. bits 3 and 10), and flips them back to their true values, successfully recovering the original 7-bit message without error.',
    discussion:
      'BCH codes provide mathematically rigorous, programmable error protection. By adjusting the code parameters (n, k, t), engineers can tailor error correction power to the channel conditions. BCH codes are widely deployed in solid-state flash memory controllers (NAND flash), DVB-S2 digital satellite broadcasting, and optical disk formats.',
    conclusion:
      'Successfully verified the encoding and decoding of a binary (15, 7, 2) BCH code, demonstrating systematic parity generation and complete correction of multi-bit random errors.',
    target: 'modlab',
    preset: { scheme: 'BPSK', snrDb: 10, bitCount: 1000, targetBer: 1e-3 },
  },
]

export function getExperiment(id: string): Experiment | undefined {
  return EXPERIMENTS.find((e) => e.id === id)
}
