export interface ReportFigure {
  src: string
  caption: string
  width?: string
}

export interface SimulationParam {
  name: string
  value: string
  description?: string
}

export interface AcademicReportTemplate {
  expId: string
  expNumber: number
  title: string
  courseCode: string
  courseTitle: string
  department: string
  institution: string

  // Customizable starter text for student input
  defaultObjectives: string[]
  defaultTheory: string
  defaultApparatus: string[]
  defaultDiscussion: string
  defaultConclusion: string

  // Virtual laboratory configuration parameters
  simulationParameters: SimulationParam[]

  // Theoretical schematic block diagrams (no hardware kit photos)
  blockDiagrams: ReportFigure[]
}

export const ACADEMIC_REPORT_TEMPLATES: Record<string, AcademicReportTemplate> = {
  exp1: {
    expId: 'exp1',
    expNumber: 1,
    title: 'Study on Amplitude Shift Keying (ASK) Modulation & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the operational principle of Amplitude Shift Keying (ASK) modulation and demodulation.',
      'To generate and analyze ASK modulated waveforms using the ModuLab virtual laboratory simulation engine.',
      'To recover original digital binary data from the modulated signal using envelope detection and threshold slicing.',
      'To evaluate the impact of carrier frequency, bit duration, and channel noise on signal recovery fidelity.',
    ],

    defaultTheory:
      'Amplitude Shift Keying (ASK) is a digital passband modulation technique in which the amplitude of a sinusoidal carrier wave is varied in accordance with the incoming digital bitstream, while its frequency and phase remain fixed.\n\nIn binary On-Off Keying (OOK), logic 1 transmits the carrier at full amplitude Ac*cos(2*pi*fc*t), while logic 0 completely suppresses the carrier (zero amplitude). At the receiver, demodulation can be performed asynchronously using an envelope detector (diode rectifier and RC low-pass filter) followed by a voltage threshold comparator, or coherently using a product detector multiplying the received waveform with a locally synchronized carrier.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Virtual Signal Generator & Binary Data Pattern Synthesizer (10 Hz – 1 MHz)',
      'Digital Storage Oscilloscope (DSO) Real-Time Vector Waveform Display Engine',
      'Envelope Detector & Synchronous Product Demodulator Modules',
      'Personal Computer Workstation with Modern Web Browser (Chrome / Edge / Firefox)',
    ],

    simulationParameters: [
      { name: 'Input Bit Sequence', value: '[1 1 0 1 0 0 1 0 0 1]', description: 'Standard 10-bit test pattern' },
      { name: 'Carrier Frequency (fc)', value: '10 Hz (scaled) / 100 kHz (nominal)', description: 'Sinusoidal carrier oscillation' },
      { name: 'Bit Duration (Tb)', value: '1.0 s', description: 'Duration of each transmitted bit' },
      { name: 'Sampling Rate (fs)', value: '1000 Hz', description: 'Virtual DSO sampling frequency' },
      { name: 'Carrier Amplitude (Ac)', value: '1.0 V', description: 'Peak amplitude for logic 1' },
      { name: 'Detection Slicer Threshold', value: '0.5 V', description: 'Midpoint voltage for decision slicing' },
      { name: 'Channel Configuration', value: 'AWGN Channel (SNR = 10 dB – 25 dB)', description: 'Simulation channel model' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab1_fig/ask_bm.jpg',
        caption: 'Figure 1.1: Block Diagram of ASK Product Modulator',
        width: 'max-w-xs',
      },
      {
        src: '/lab_figures/lab1_fig/ask_bdam.jpg',
        caption: 'Figure 1.2: Block Diagram of Asynchronous ASK Envelope Demodulator',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab1_fig/ask_bdsm.jpg',
        caption: 'Figure 1.3: Block Diagram of Synchronous ASK Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Amplitude Shift Keying (ASK) modulation and demodulation were simulated and analyzed using the ModuLab virtual laboratory platform.\n\nThe input test bitstream [1 1 0 1 0 0 1 0 0 1] was modulated onto a 10 Hz sinusoidal carrier. The resulting waveform exhibited full-amplitude oscillations during logic 1 intervals and flat zero-voltage intervals during logic 0. At the receiver, the envelope detector successfully extracted the envelope, and the threshold comparator reconstructed the original square pulses with 100% fidelity.\n\nASK requires minimal circuit complexity and narrow transmission bandwidth compared to FSK and PSK. However, because information resides exclusively in the signal amplitude, ASK is vulnerable to amplitude fading and channel noise. In high-noise environments, adaptive thresholding or coherent detection is required to maintain low bit error rates.',

    defaultConclusion:
      'The experiment successfully demonstrated the working principle of ASK modulation and demodulation in the ModuLab virtual laboratory environment, reinforcing theoretical understanding and confirming complete signal recovery.',
  },

  exp2: {
    expId: 'exp2',
    expNumber: 2,
    title: 'Study on Frequency Shift Keying (FSK) Modulation & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Frequency Shift Keying (FSK) modulation and demodulation.',
      'To generate and observe FSK modulated waveforms across mark and space frequencies.',
      'To recover original digital data using coherent correlation and dual-bandpass filtering.',
      'To compare the noise resilience of FSK against amplitude-modulated systems.',
    ],

    defaultTheory:
      'Frequency Shift Keying (FSK) is a digital frequency modulation scheme in which the frequency of a constant-amplitude carrier shifts between two discrete values according to the binary input.\n\nA binary 1 is represented by a higher mark frequency f1, while a binary 0 is represented by a lower space frequency f0. Because the carrier amplitude remains constant, FSK offers significantly higher immunity to amplitude noise, fading, and amplifier non-linearities than ASK. Demodulation is implemented coherently using matched filters correlating with f1 and f0, or non-coherently using parallel bandpass filters and envelope detectors.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Dual-Frequency Mark/Space Synthesizer Module',
      'Dual-Channel Real-Time Oscilloscope Waveform Display',
      'Coherent Matched Filter & Cross-Correlation Demodulator',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Input Bit Sequence', value: '[1 1 0 1 0 0 1 0 0 1]', description: 'Standard 10-bit test pattern' },
      { name: 'Mark Frequency (f1)', value: '12 Hz (logic 1)', description: 'Higher frequency for binary 1' },
      { name: 'Space Frequency (f0)', value: '6 Hz (logic 0)', description: 'Lower frequency for binary 0' },
      { name: 'Bit Duration (Tb)', value: '1.0 s', description: 'Duration of each transmitted bit' },
      { name: 'Sampling Rate (fs)', value: '1000 Hz', description: 'Virtual DSO sampling frequency' },
      { name: 'Carrier Amplitude', value: '1.0 V (constant)', description: 'Constant envelope transmission' },
      { name: 'Demodulation Mode', value: 'Coherent Matched Filter / Envelope Discriminator', description: 'Detection technique' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab2_fig/fsk_bm.jpg',
        caption: 'Figure 2.1: Block Diagram of FSK Frequency Selector Modulator',
        width: 'max-w-xs',
      },
      {
        src: '/lab_figures/lab2_fig/fsk_bdam.jpg',
        caption: 'Figure 2.2: Block Diagram of Asynchronous Dual-Filter FSK Demodulator',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab2_fig/fsk_bdsm.jpg',
        caption: 'Figure 2.3: Block Diagram of Synchronous Coherent FSK Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Frequency Shift Keying (FSK) modulation and coherent demodulation were analyzed using the ModuLab virtual laboratory simulation engine.\n\nThe input digital sequence shifted the carrier between 12 Hz for logic 1 and 6 Hz for logic 0 while maintaining a strictly constant envelope amplitude of 1.0 V. The received waveform was correlated against local reference carriers, enabling clean decision slicing even in the presence of noise.\n\nBecause data is conveyed in frequency shifts rather than amplitude, FSK is robust against channel attenuation and power amplifier non-linearities, making it widely used in voiceband modems, caller ID, and industrial telemetry.',

    defaultConclusion:
      'The experiment confirmed the constant-envelope property and frequency-switching behavior of FSK, demonstrating superior noise resilience compared to ASK.',
  },

  exp3: {
    expId: 'exp3',
    expNumber: 3,
    title: 'Study on Line Coding Techniques.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To study fundamental baseband line coding techniques used in digital communication links.',
      'To generate and analyze Unipolar NRZ, Polar NRZ, Bipolar RZ, Manchester, and AMI waveforms.',
      'To evaluate DC component elimination, bandwidth consumption, and self-clocking synchronization.',
    ],

    defaultTheory:
      'Line coding converts binary sequences into discrete time-continuous voltage pulses for baseband transmission over physical channels.\n\nImportant design criteria include eliminating the DC component (to permit AC transformer coupling), ensuring self-clocking synchronization transitions (even during long strings of identical bits), and minimizing transmission bandwidth.\n\nUnipolar NRZ maps 1 to +V and 0 to 0V (has DC bias). Polar NRZ maps 1 to +V and 0 to -V (symmetric, higher noise margin). Bipolar RZ returns to zero volts in the second half of each bit period. Manchester encoding introduces a transition in the exact center of every bit, providing clock synchronization. Alternate Mark Inversion (AMI) alternates the polarity of successive 1s between +V and -V while representing 0 as 0V, completely eliminating DC bias.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Digital Pattern Generator & Line Encoder Simulation Module',
      'Virtual Multichannel Digital Oscilloscope with Timebase Controls',
      'Baseband Line Decoder & Eye-Diagram Analyzer',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Test Bit Sequence', value: '[0 0 1 1 0 0 1 0 0 0 1 0]', description: '12-bit test pattern with run of 0s' },
      { name: 'Clock Rates Tested', value: '1 kHz, 2 kHz, 5 kHz, 8 kHz', description: 'Baseband transmission clock rates' },
      { name: 'Logic Voltage Levels', value: '+5.0 V / 0.0 V (Unipolar), ±5.0 V (Polar / Bipolar)', description: 'Peak-to-peak pulse swing' },
      { name: 'Duty Cycle', value: '50% for Return-to-Zero (RZ)', description: 'Pulse width ratio' },
      { name: 'Encoding Standards', value: 'Unipolar NRZ, Polar NRZ, Bipolar RZ, Manchester, AMI', description: 'Five primary line codes' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab3_fig/gr.jpg',
        caption: 'Figure 3.1: Line Coding Waveforms and Signaling Formats',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, five foundational baseband line codes were generated and evaluated in the ModuLab virtual laboratory platform.\n\nUnipolar NRZ was simple to generate but suffered from baseline wander due to its large DC component. Polar NRZ provided a wider noise margin by doubling the constellation distance. Manchester coding guaranteed a mid-bit transition in every single bit, ensuring continuous clock recovery at the expense of doubling the required transmission bandwidth. AMI effectively eliminated DC bias by alternating the polarity of successive logic 1s, enabling transformer coupling and error detection via bipolar violations.',

    defaultConclusion:
      'The experiment successfully demonstrated the characteristics and practical engineering trade-offs between spectral efficiency, DC bias, and synchronization across the five primary line codes.',
  },

  exp4: {
    expId: 'exp4',
    expNumber: 4,
    title: 'Study on Pulse Amplitude Modulation (PAM) & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Pulse Amplitude Modulation (PAM) in Natural and Flat-Top sampling modes.',
      'To verify the Nyquist-Shannon sampling theorem (fs >= 2*fm) and observe spectral aliasing.',
      'To recover the continuous message signal using an active low-pass reconstruction filter.',
    ],

    defaultTheory:
      'Pulse Amplitude Modulation (PAM) is an analog pulse modulation technique where the amplitudes of regularly spaced rectangular pulses are varied in proportion to the instantaneous amplitude of a continuous message signal m(t).\n\nIn Natural PAM, the pulse tops follow the continuous contours of the input signal during the pulse duration tau. In Flat-Top PAM, a sample-and-hold circuit clamps the pulse amplitude to the value sampled at the arrival instant. According to the Nyquist theorem, the sampling frequency fs must satisfy fs >= 2*fm to prevent aliasing. Low-pass filtering reconstructs the original analog signal.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Virtual Audio Signal Generator (Sine Wave 100 Hz – 5 kHz)',
      'Pulse Train Clock Generator & Sample-and-Hold Synthesizer',
      'Active Butterworth Low-Pass Reconstruction Filter Engine',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Modulating Frequency (fm)', value: '960 Hz', description: 'Sinusoidal message tone' },
      { name: 'Sampling Frequency (fs)', value: '15.36 kHz (Nyquist rate: 1.92 kHz)', description: 'Over-sampled pulse train' },
      { name: 'Sampling Duty Cycle', value: '35%', description: 'Pulse duration to period ratio' },
      { name: 'Sampling Modes', value: 'Natural Sampling & Flat-Top Sample-and-Hold', description: 'PAM architectures' },
      { name: 'Reconstruction Filter', value: 'Active Butterworth Low-Pass (fc = 1.5 kHz)', description: 'Reconstruction filter' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab4_fig/exp04/pambd.png',
        caption: 'Figure 4.1: Block Diagram of PAM Modulator and Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Pulse Amplitude Modulation (PAM) was generated and demodulated using the ModuLab virtual laboratory simulation engine.\n\nA 960 Hz sine wave was sampled at 15.36 kHz, comfortably satisfying the Nyquist rate requirement (fs >= 2*fm). The natural PAM waveform followed the modulating envelope accurately, while flat-top PAM showed sample-and-hold discretization. Demodulation via the active low-pass filter successfully eliminated high-frequency sampling harmonics, recovering the original 960 Hz sinusoid with minimal distortion.',

    defaultConclusion:
      'The experiment validated the sampling theorem and confirmed successful analog reconstruction from discrete-time amplitude pulses.',
  },

  exp5: {
    expId: 'exp5',
    expNumber: 5,
    title: 'Study on Pulse Width Modulation (PWM) & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Pulse Width Modulation (PWM) and Demodulation.',
      'To generate PWM signals by comparing an analog message signal with a sawtooth/ramp carrier.',
      'To recover the continuous modulating signal using an RC integrator low-pass filter.',
    ],

    defaultTheory:
      'Pulse Width Modulation (PWM), also termed Pulse Duration Modulation (PDM), is a pulse modulation scheme in which the width (duration) of each pulse is varied proportionally to the instantaneous amplitude of the message signal, while the amplitude and recurrence period remain constant.\n\nPWM is generated by feeding the analog message and a high-frequency sawtooth ramp to a voltage comparator. When the message voltage exceeds the ramp voltage, the output switches high, expanding the pulse width during positive signal peaks and narrowing it during negative peaks. Demodulation is accomplished with a simple low-pass filter that averages the pulse energy.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Analog Function Generator (Sine 960 Hz)',
      'Sawtooth Carrier Ramp Synthesizer (10 kHz)',
      'High-Speed Analog Voltage Comparator & LPF Integrator',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Modulating Frequency (fm)', value: '960 Hz', description: 'Sinusoidal message signal' },
      { name: 'Sawtooth Carrier (fc)', value: '10.0 kHz', description: 'Linear ramp carrier frequency' },
      { name: 'Comparator Threshold', value: 'Dynamic Slicing Level', description: 'Intersection comparison' },
      { name: 'Duty Cycle Range', value: '10% to 90%', description: 'Linear modulation span' },
      { name: 'Reconstruction Filter', value: 'Passive RC Low-Pass Integrator', description: 'Pulse-averaging demodulator' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab4_fig/exp05/pwmbd.png',
        caption: 'Figure 5.1: Block Diagram of Comparator-Based PWM Modulator',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab4_fig/exp05/pwmbm.png',
        caption: 'Figure 5.2: Block Diagram of PWM Low-Pass Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Pulse Width Modulation (PWM) was synthesized by comparing a 960 Hz message sinusoid against a 10 kHz sawtooth carrier.\n\nThe comparator output produced rectangular pulses whose duty cycles varied linearly between 10% and 90% in proportion to the message voltage. Because information is conveyed in pulse durations rather than amplitudes, PWM is highly immune to amplitude noise and can be driven through non-linear switching stages with near 90% power efficiency. Demodulation using a low-pass filter smoothed the pulse train into the original continuous waveform.',

    defaultConclusion:
      'The experiment confirmed the relationship between message amplitude and pulse duration, demonstrating the principles of PWM generation and low-pass detection.',
  },

  exp6: {
    expId: 'exp6',
    expNumber: 6,
    title: 'Study on Pulse Position Modulation (PPM) & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Pulse Position Modulation (PPM) and its derivation from PWM.',
      'To generate PPM pulses using a monostable multivibrator triggered by PWM trailing edges.',
      'To demodulate PPM signals using an RS flip-flop converter followed by a low-pass filter.',
    ],

    defaultTheory:
      'Pulse Position Modulation (PPM) is an analog pulse modulation technique in which the position of a constant-width pulse is shifted relative to a fixed clock reference in proportion to the instantaneous amplitude of the message signal.\n\nPPM is generated from PWM by triggering a monostable multivibrator on the trailing (falling) edges of the PWM pulses. Since the trailing edges shift in time with message amplitude, the narrow pulses produced by the multivibrator shift in time proportionally. At the receiver, an RS flip-flop is set by a synchronized clock pulse and reset by the incoming PPM pulse, reconstructing PWM for subsequent low-pass filtering.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'PWM Generator & Monostable Multivibrator Simulation Module',
      'Digital Storage Oscilloscope Dual-Trace Channel Engine',
      'RS Flip-Flop Converter & Active Reconstruction Filter',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Modulating Frequency (fm)', value: '959 Hz', description: 'Sinusoidal message signal' },
      { name: 'Pulse Recurrence Rate', value: '5.0 kHz', description: 'Sampling clock rate' },
      { name: 'Pulse Duration (tau)', value: '30 microseconds', description: 'Constant narrow pulse width' },
      { name: 'Modulation Sensitivity (kPpm)', value: '0.35', description: 'Position displacement factor' },
      { name: 'Demodulation Architecture', value: 'PPM-to-PWM Conversion via RS Flip-Flop + LPF', description: 'Reconstruction pipeline' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab4_fig/exp06/ppmm.png',
        caption: 'Figure 6.1: Block Diagram of Monostable PPM Modulator',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab4_fig/exp06/ppmdm.png',
        caption: 'Figure 6.2: Block Diagram of RS Flip-Flop PPM Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Pulse Position Modulation (PPM) and demodulation were generated and studied using the ModuLab virtual laboratory simulation engine.\n\nThe monostable multivibrator triggered clean narrow pulses on the falling edges of the PWM signal, creating a pulse train whose positions shifted with the analog input. PPM offers superior noise immunity compared to PAM and PWM because amplitude variations do not carry information and pulse widths remain fixed, resulting in constant average transmitter power dissipation. Demodulation via the RS flip-flop cleanly reconstructed the PWM waveform before low-pass filtering.',

    defaultConclusion:
      'The experiment validated the constant-energy transmission characteristics and position-displacement mechanism of PPM modulation and demodulation.',
  },

  exp7: {
    expId: 'exp7',
    expNumber: 7,
    title: 'Study on Pulse Code Modulation (PCM) & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the fundamental processes of Pulse Code Modulation: Sampling, Quantization, and Encoding.',
      'To evaluate quantization step size, quantization error, and Signal-to-Quantization-Noise Ratio (SQNR).',
      'To reconstruct the analog signal using a digital-to-analog converter (DAC) and low-pass filter.',
    ],

    defaultTheory:
      'Pulse Code Modulation (PCM) is the standard method for converting continuous analog signals into digital binary representations.\n\nPCM involves three sequential operations: 1. Sampling: Converting the continuous-time signal into discrete-time samples at a rate fs >= 2*fm. 2. Quantization: Rounding continuous sample amplitudes to the nearest of L = 2^n discrete levels, introducing a quantization error bound by +/- delta / 2. 3. Encoding: Converting each quantized amplitude into an n-bit binary codeword. Demodulation is accomplished with a DAC followed by a smoothing reconstruction filter.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Analog Test Signal Synthesizer (1 kHz Tone)',
      'Uniform Quantizer & 8-bit Binary PCM Encoder Module',
      'R-2R Ladder DAC & Reconstruction Filter Simulation Module',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Analog Input Frequency', value: '1000 Hz Tone', description: 'Test message signal' },
      { name: 'Sampling Rate (fs)', value: '8000 Hz', description: 'Standard digital telephony rate (ITU-T G.711)' },
      { name: 'Quantization Resolution', value: '8 bits per sample (256 discrete levels)', description: 'Uniform quantizer' },
      { name: 'Bit Rate', value: '64 kbps (8000 samples/s * 8 bits)', description: 'Serial digital bit rate' },
      { name: 'Theoretical SQNR', value: '6.02 * n + 1.76 = 49.92 dB', description: 'Signal-to-quantization-noise ratio' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab5_fig/exp7/pcm_bd.jpg',
        caption: 'Figure 7.1: Block Diagram of PCM Encoder and Decoder System',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Pulse Code Modulation (PCM) was simulated using the ModuLab virtual laboratory environment.\n\nA 1000 Hz sinusoid was sampled at 8000 Hz and mapped into 256 quantization levels using an 8-bit uniform quantizer, yielding the standard telecommunications bit rate of 64 kbps. The measured SQNR closely matched the theoretical expectation of approximately 49.9 dB. Reconstructing the quantized samples through a DAC and Butterworth low-pass filter restored the original sinusoid with high fidelity and zero phase drift.',

    defaultConclusion:
      'The experiment verified the complete PCM conversion chain: sampling, uniform quantization, binary coding, and DAC analog reconstruction.',
  },

  exp8: {
    expId: 'exp8',
    expNumber: 8,
    title: 'Study on Delta Modulation (DM) & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of 1-bit Delta Modulation (DM) and feedback approximation.',
      'To analyze the two primary distortions in DM: Slope Overload Distortion and Granular Noise.',
      'To reconstruct the analog signal using an RC integrator and smoothing filter.',
    ],

    defaultTheory:
      'Delta Modulation (DM) is a 1-bit digital pulse modulation technique in which only the sign of the difference between successive samples is transmitted, rather than the complete multibit sample value.\n\nThe input sample is compared against an accumulated approximation generated by an integrator. If the input exceeds the approximation, a logic 1 is transmitted and the integrator steps up by delta. Otherwise, a logic 0 is transmitted and the integrator steps down by delta. Two primary distortions can occur: slope overload distortion (when the signal changes faster than the maximum integrator slew rate delta * fs) and granular noise (hunting during flat signal intervals).',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Signal Generator & Variable Step-Size Integrator Module',
      'High-Speed Voltage Comparator & 1-bit Sampler Simulation Engine',
      'RC Integrator Demodulator & Smoothing Filter',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Modulating Frequency (fm)', value: '959 Hz', description: 'Sinusoidal message signal' },
      { name: 'Sampling Frequency (fs)', value: '32.0 kHz', description: 'High over-sampling frequency' },
      { name: 'Step Size (Delta)', value: '0.05 V', description: 'Fixed quantization step' },
      { name: 'Slew Rate Bound', value: 'Delta * fs = 1600 V/s', description: 'Maximum tracking slope' },
      { name: 'Demodulation Mode', value: 'RC Integrator & Active Smoothing Filter', description: 'Accumulator reconstruction' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab5_fig/exp8/dmm.jpg',
        caption: 'Figure 8.1: Block Diagram of 1-Bit Delta Modulator',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab5_fig/exp8/dmd.jpg',
        caption: 'Figure 8.2: Block Diagram of Delta Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Delta Modulation (DM) was studied using the ModuLab virtual laboratory simulation engine.\n\nThe 1-bit quantization scheme simplified hardware complexity significantly compared to 8-bit PCM. By varying the step size delta and sampling rate fs, the balance between slope overload and granular noise was analyzed. A step size of 0.05 V at 32 kHz tracking rate satisfied the slope condition for the 959 Hz test tone, enabling clean staircase approximation and low-distortion reconstruction.',

    defaultConclusion:
      'The experiment confirmed the operational mechanisms and trade-offs of Delta Modulation, demonstrating effective analog reconstruction via simple integration.',
  },

  exp9: {
    expId: 'exp9',
    expNumber: 9,
    title: 'Study on Gaussian Minimum Shift Keying (GMSK) Modulation & Demodulation.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Gaussian Minimum Shift Keying (GMSK) continuous-phase modulation.',
      'To analyze the spectral compactness achieved by Gaussian pre-modulation pulse filtering.',
      'To evaluate the trade-off between bandwidth-time product (BT) and inter-symbol interference (ISI).',
    ],

    defaultTheory:
      'Gaussian Minimum Shift Keying (GMSK) is a continuous-phase frequency shift keying (CPFSK) modulation scheme widely adopted in GSM cellular networks, Bluetooth, and satellite links.\n\nGMSK is derived from MSK by passing rectangular binary NRZ pulses through a Gaussian low-pass filter prior to frequency modulation. The Gaussian filter rounds off sharp phase transitions, dramatically suppressing out-of-band spectral sidelobes. The bandwidth-time product BT governs the compromise between spectral containment and inter-symbol interference. GSM standardizes BT = 0.3.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Gaussian Low-Pass Filter Pulse Shaper (BT = 0.3)',
      'Frequency Modulator & Vector I/Q Modulator Engine',
      'Quadrature Demodulator & Viterbi Sequence Estimator Module',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Input Bit Sequence', value: '[1 0 1 1 0 0 1 0 1 1 0 1]', description: '12-bit test pattern' },
      { name: 'Bandwidth-Time Product (BT)', value: '0.30 (GSM Standard)', description: 'Gaussian filter parameter' },
      { name: 'Modulation Index (h)', value: '0.50', description: 'Minimum shift keying index' },
      { name: 'Samples Per Symbol', value: '16 samples', description: 'Simulation oversampling factor' },
      { name: 'Demodulation Architecture', value: 'Coherent Quadrature I/Q Demodulator', description: 'Detection technique' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab6_fig/exp9/modulation.png',
        caption: 'Figure 9.1: Block Diagram of GMSK Modulator with Gaussian Pre-Filter',
        width: 'max-w-md',
      },
      {
        src: '/lab_figures/lab6_fig/exp9/demod.png',
        caption: 'Figure 9.2: Block Diagram of GMSK Quadrature Demodulator',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, Gaussian Minimum Shift Keying (GMSK) was simulated and analyzed using the ModuLab virtual laboratory platform.\n\nApplying a Gaussian pre-filter with BT = 0.3 rounded the binary baseband pulses, effectively eliminating high-frequency spectral sidebands and achieving steep spectral roll-off. Because GMSK maintains a strictly constant envelope, transmitter power amplifiers can operate in non-linear saturation mode without spectral regrowth, conserving power in mobile handsets. Demodulation via coherent quadrature correlation recovered the transmitted bit sequence with zero errors.',

    defaultConclusion:
      'The experiment confirmed the spectral compactness and constant envelope properties of GMSK modulation, verifying its suitability for power-efficient wireless systems.',
  },

  exp10: {
    expId: 'exp10',
    expNumber: 10,
    title: 'Study on Error Control Coding using Bose-Chaudhuri-Hocquenghem (BCH) Codes.',
    courseCode: 'ETE 3112',
    courseTitle: 'Sessional Based on ETE 3111',
    department: 'Department of Electronics & Telecommunication Engineering',
    institution: 'Rajshahi University of Engineering & Technology (RUET)',

    defaultObjectives: [
      'To understand the principles of Forward Error Correction (FEC) using cyclic BCH codes.',
      'To implement a systematic BCH(15, 7, t=2) encoder using generator polynomials over Galois Field GF(2^4).',
      'To demonstrate syndrome computation, error-location polynomial calculation, and 2-bit error correction.',
    ],

    defaultTheory:
      'Bose-Chaudhuri-Hocquenghem (BCH) codes form a versatile class of powerful cyclic error-correcting codes used extensively in digital communications, flash memory, and satellite transmission.\n\nA BCH(n, k, t) code encodes k information bits into an n-bit codeword with the ability to correct up to t random bit errors. Systematic encoding is performed by dividing the shifted message polynomial x^(n-k)*m(x) by a generator polynomial g(x) over GF(2^m). The remainder r(x) constitutes the parity bits. The decoder computes syndrome values, determines error-locator roots via Chien search, and inverts the corrupted bit positions.',

    defaultApparatus: [
      'ModuLab — Digital Communication Virtual Laboratory Platform (https://modulab.ruet.ac.bd)',
      'Binary Information Generator & LFSR Polynomial Encoder Module',
      'Configurable Bit-Error Injection Channel Simulation Engine',
      'BCH Syndrome Evaluator & Berlekamp-Massey Algebraic Decoder',
      'Personal Computer Workstation with Modern Web Browser',
    ],

    simulationParameters: [
      { name: 'Code Parameters', value: 'BCH(15, 7, t=2)', description: 'n=15 codeword, k=7 message, t=2 error correction' },
      { name: 'Galois Field', value: 'GF(2^4) with primitive polynomial p(x) = x^4 + x + 1', description: 'Finite field structure' },
      { name: 'Generator Polynomial g(x)', value: 'x^8 + x^7 + x^6 + x^4 + 1', description: '8 parity-check bits' },
      { name: 'Injected Error Vector', value: 'Errors at bit positions 3 and 10', description: 'Deliberate channel bit flips' },
      { name: 'Decoding Algorithm', value: 'Syndrome Computation & Chien Error-Locator Search', description: 'Algebraic error correction' },
    ],

    blockDiagrams: [
      {
        src: '/lab_figures/lab6_fig/exp10/Block diagram.png',
        caption: 'Figure 10.1: Block Diagram of BCH Encoder and Algebraic Syndrome Decoder',
        width: 'max-w-md',
      },
    ],

    defaultDiscussion:
      'In this experiment, a BCH(15, 7, 2) forward error correction system was simulated in the ModuLab virtual laboratory environment.\n\nA 7-bit information vector was encoded into a 15-bit codeword by appending 8 parity bits. Two deliberate bit errors were introduced during transmission. The algebraic decoder evaluated the syndrome vector, determined the error-locator polynomial, and accurately located and inverted both corrupted bit positions. The decoded payload showed zero residual bit errors, demonstrating substantial coding gain over unencoded transmission.',

    defaultConclusion:
      'The experiment demonstrated the mathematical foundation and practical effectiveness of BCH cyclic error correction coding.',
  },
}
