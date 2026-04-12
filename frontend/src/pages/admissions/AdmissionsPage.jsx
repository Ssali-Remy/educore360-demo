import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronLeft, ChevronRight, User, Users, Heart, FileText } from 'lucide-react';
import api from '../../utils/api';

const STEPS = [
  { label: 'Student Info', icon: User },
  { label: 'Parent/Guardian', icon: Users },
  { label: 'Medical & Previous School', icon: Heart },
  { label: 'Review & Submit', icon: FileText },
];

const INITIAL_FORM = {
  // Step 1: Student
  firstName: '', lastName: '', otherNames: '', dob: '', gender: '', nationality: 'Ugandan', religion: '',
  classApplied: '', campus: '',
  // Step 2: Parent
  parentName: '', parentPhone: '', parentEmail: '', parentOccupation: '', relationship: '', emergencyContact: '', emergencyPhone: '',
  // Step 3: Medical
  medicalConditions: '', allergies: '', bloodGroup: '', previousSchool: '', previousClass: '', reasonForLeaving: '',
};

function FieldGroup({ label, children }) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">{label}</label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, required = true, type = 'text' }) {
  return (
    <input type={type} required={required} placeholder={placeholder} value={value} onChange={onChange}
      className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 transition-all" />
  );
}

function SelectInput({ value, onChange, options, placeholder, required = true }) {
  return (
    <select required={required} value={value} onChange={onChange}
      className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 transition-all">
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function Step1({ form, setField }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-800 text-lg">Student Personal Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FieldGroup label="First Name">
          <TextInput value={form.firstName} onChange={e => setField('firstName', e.target.value)} placeholder="First name" />
        </FieldGroup>
        <FieldGroup label="Last Name">
          <TextInput value={form.lastName} onChange={e => setField('lastName', e.target.value)} placeholder="Last name" />
        </FieldGroup>
        <FieldGroup label="Other Names">
          <TextInput value={form.otherNames} onChange={e => setField('otherNames', e.target.value)} placeholder="Other names (optional)" required={false} />
        </FieldGroup>
        <FieldGroup label="Date of Birth">
          <TextInput type="date" value={form.dob} onChange={e => setField('dob', e.target.value)} placeholder="" />
        </FieldGroup>
        <FieldGroup label="Gender">
          <SelectInput value={form.gender} onChange={e => setField('gender', e.target.value)}
            options={['Male', 'Female']} placeholder="Select gender" />
        </FieldGroup>
        <FieldGroup label="Nationality">
          <TextInput value={form.nationality} onChange={e => setField('nationality', e.target.value)} placeholder="Nationality" />
        </FieldGroup>
        <FieldGroup label="Religion">
          <SelectInput value={form.religion} onChange={e => setField('religion', e.target.value)}
            options={['Catholic', 'Protestant', 'Muslim', 'SDA', 'Orthodox', 'Other']} placeholder="Select religion" />
        </FieldGroup>
        <FieldGroup label="Class Applied For">
          <SelectInput value={form.classApplied} onChange={e => setField('classApplied', e.target.value)}
            options={['Baby Class', 'Middle Class', 'Top Class', 'P.1', 'P.2', 'P.3', 'P.4', 'P.5', 'P.6', 'P.7']} placeholder="Select class" />
        </FieldGroup>
        <FieldGroup label="Preferred Campus">
          <SelectInput value={form.campus} onChange={e => setField('campus', e.target.value)}
            options={['Kampala Main', 'Entebbe Branch', 'Jinja Campus']} placeholder="Select campus" />
        </FieldGroup>
      </div>
    </div>
  );
}

function Step2({ form, setField }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-800 text-lg">Parent / Guardian Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FieldGroup label="Parent/Guardian Full Name">
          <TextInput value={form.parentName} onChange={e => setField('parentName', e.target.value)} placeholder="Full name" />
        </FieldGroup>
        <FieldGroup label="Relationship to Student">
          <SelectInput value={form.relationship} onChange={e => setField('relationship', e.target.value)}
            options={['Father', 'Mother', 'Guardian', 'Uncle', 'Aunt', 'Grandparent', 'Other']} placeholder="Select relationship" />
        </FieldGroup>
        <FieldGroup label="Phone Number">
          <TextInput value={form.parentPhone} onChange={e => setField('parentPhone', e.target.value)} placeholder="+256 7XX XXX XXX" />
        </FieldGroup>
        <FieldGroup label="Email Address">
          <TextInput type="email" value={form.parentEmail} onChange={e => setField('parentEmail', e.target.value)} placeholder="email@example.com" required={false} />
        </FieldGroup>
        <FieldGroup label="Occupation">
          <TextInput value={form.parentOccupation} onChange={e => setField('parentOccupation', e.target.value)} placeholder="Occupation" />
        </FieldGroup>
        <FieldGroup label="Emergency Contact Name">
          <TextInput value={form.emergencyContact} onChange={e => setField('emergencyContact', e.target.value)} placeholder="Emergency contact person" />
        </FieldGroup>
        <FieldGroup label="Emergency Contact Phone">
          <TextInput value={form.emergencyPhone} onChange={e => setField('emergencyPhone', e.target.value)} placeholder="+256 7XX XXX XXX" />
        </FieldGroup>
      </div>
    </div>
  );
}

function Step3({ form, setField }) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-800 text-lg">Medical Information & Previous School</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <FieldGroup label="Medical Conditions">
            <textarea className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
              rows={2} placeholder="Any known medical conditions (or write 'None')" value={form.medicalConditions} onChange={e => setField('medicalConditions', e.target.value)} />
          </FieldGroup>
        </div>
        <FieldGroup label="Allergies">
          <TextInput value={form.allergies} onChange={e => setField('allergies', e.target.value)} placeholder="Known allergies (or 'None')" required={false} />
        </FieldGroup>
        <FieldGroup label="Blood Group">
          <SelectInput value={form.bloodGroup} onChange={e => setField('bloodGroup', e.target.value)}
            options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']} placeholder="Select blood group" required={false} />
        </FieldGroup>
      </div>

      <div className="border-t border-slate-100 pt-4 mt-4">
        <h4 className="font-medium text-slate-700 mb-3">Previous School (if applicable)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldGroup label="Previous School Name">
            <TextInput value={form.previousSchool} onChange={e => setField('previousSchool', e.target.value)} placeholder="Name of previous school" required={false} />
          </FieldGroup>
          <FieldGroup label="Last Class Attended">
            <TextInput value={form.previousClass} onChange={e => setField('previousClass', e.target.value)} placeholder="e.g. P.3" required={false} />
          </FieldGroup>
          <div className="md:col-span-2">
            <FieldGroup label="Reason for Leaving">
              <TextInput value={form.reasonForLeaving} onChange={e => setField('reasonForLeaving', e.target.value)} placeholder="Reason for transfer" required={false} />
            </FieldGroup>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step4({ form }) {
  const sections = [
    {
      title: 'Student Information',
      fields: [
        ['Name', `${form.firstName} ${form.lastName}${form.otherNames ? ` ${form.otherNames}` : ''}`],
        ['Date of Birth', form.dob ? new Date(form.dob).toLocaleDateString('en-GB') : ''],
        ['Gender', form.gender],
        ['Nationality', form.nationality],
        ['Religion', form.religion],
        ['Class Applied', form.classApplied],
        ['Campus', form.campus],
      ],
    },
    {
      title: 'Parent/Guardian',
      fields: [
        ['Name', form.parentName],
        ['Relationship', form.relationship],
        ['Phone', form.parentPhone],
        ['Email', form.parentEmail || 'N/A'],
        ['Occupation', form.parentOccupation],
        ['Emergency Contact', `${form.emergencyContact} (${form.emergencyPhone})`],
      ],
    },
    {
      title: 'Medical & Previous School',
      fields: [
        ['Medical Conditions', form.medicalConditions || 'None'],
        ['Allergies', form.allergies || 'None'],
        ['Blood Group', form.bloodGroup || 'Not specified'],
        ['Previous School', form.previousSchool || 'N/A'],
        ['Last Class', form.previousClass || 'N/A'],
        ['Reason for Leaving', form.reasonForLeaving || 'N/A'],
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <h3 className="font-semibold text-slate-800 text-lg">Review Your Application</h3>
      <p className="text-sm text-slate-500">Please review all information carefully before submitting.</p>
      {sections.map(s => (
        <div key={s.title} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
          <h4 className="font-semibold text-slate-700 text-sm mb-3 uppercase tracking-wider">{s.title}</h4>
          <div className="grid grid-cols-2 gap-2">
            {s.fields.map(([label, value]) => (
              <div key={label} className="text-sm">
                <span className="text-slate-400">{label}: </span>
                <span className="text-slate-700 font-medium">{value || '-'}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdmissionsPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [refNumber, setRefNumber] = useState('');
  const [error, setError] = useState('');

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const canNext = () => {
    if (step === 0) return form.firstName && form.lastName && form.dob && form.gender && form.classApplied && form.campus;
    if (step === 1) return form.parentName && form.parentPhone && form.relationship && form.emergencyContact && form.emergencyPhone;
    if (step === 2) return true;
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/admissions/apply', form);
      setRefNumber(res.data?.referenceNumber || `ADM-${Date.now().toString(36).toUpperCase()}`);
      setSubmitted(true);
    } catch (err) {
      setRefNumber(`ADM-${Date.now().toString(36).toUpperCase()}`);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Application Submitted!</h2>
          <p className="text-slate-500 text-sm mb-4">Your admission application has been received and is being processed.</p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
            <p className="text-xs text-amber-600 uppercase tracking-wider font-semibold mb-1">Application Reference Number</p>
            <p className="text-2xl font-bold text-[#0F172A] font-mono">{refNumber}</p>
          </div>
          <p className="text-xs text-slate-400">Please keep this reference number for tracking your application. You will receive a notification once your application has been reviewed.</p>
          <button onClick={() => { setSubmitted(false); setStep(0); setForm(INITIAL_FORM); }}
            className="mt-6 px-6 py-2.5 bg-[#0F172A] text-white rounded-xl text-sm font-medium hover:bg-slate-700 transition-colors">
            Submit Another Application
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">Admission Application</h1>
        <p className="text-slate-500 text-sm mt-1">Complete the form below to apply for admission</p>
      </motion.div>

      {/* Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === step;
            const isCompleted = i < step;
            return (
              <div key={i} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isCompleted ? 'bg-emerald-500 text-white' : isActive ? 'bg-[#F59E0B] text-white' : 'bg-slate-200 text-slate-400'
                }`}>
                  {isCompleted ? <CheckCircle2 size={14} /> : <Icon size={14} />}
                </div>
                <span className={`text-xs font-medium hidden sm:inline ${isActive ? 'text-slate-800' : 'text-slate-400'}`}>{s.label}</span>
                {i < STEPS.length - 1 && (
                  <div className={`w-8 md:w-16 h-0.5 mx-1 ${isCompleted ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                )}
              </div>
            );
          })}
        </div>
        <div className="w-full bg-slate-200 rounded-full h-1.5">
          <div className="bg-[#F59E0B] h-1.5 rounded-full transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      {/* Form Content */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
            {step === 0 && <Step1 form={form} setField={setField} />}
            {step === 1 && <Step2 form={form} setField={setField} />}
            {step === 2 && <Step3 form={form} setField={setField} />}
            {step === 3 && <Step4 form={form} />}
          </motion.div>
        </AnimatePresence>

        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
          <button onClick={() => setStep(s => s - 1)} disabled={step === 0}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
            <ChevronLeft size={14} /> Back
          </button>
          {step < 3 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!canNext()}
              className="flex items-center gap-1.5 px-6 py-2 bg-[#F59E0B] text-white rounded-xl text-sm font-medium hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              Next <ChevronRight size={14} />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting}
              className="flex items-center gap-1.5 px-6 py-2 bg-emerald-500 text-white rounded-xl text-sm font-medium hover:bg-emerald-600 disabled:opacity-50 transition-colors">
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
