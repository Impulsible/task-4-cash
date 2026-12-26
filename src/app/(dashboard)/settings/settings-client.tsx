/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useTransition, useRef } from "react";
import {
  User,
  Building2,
  Bell,
  Shield,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Camera,
  MapPin,
  Phone,
  Mail,
  FileText,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Check,
  Clock,
  Briefcase,
  Banknote,
  Wrench,
  HelpCircle,
} from "lucide-react";
import {
  updateProfileSettingsAction,
  updatePayoutSettingsAction,
  updateNotificationSettingsAction,
  updatePasswordAction,
  submitVerificationAction,
} from "@/actions/settings.actions";

export interface SettingsClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role?: string | null;
    isVerified?: boolean;
  };
  profile: {
    phone: string | null;
    bio: string | null;
    state: string | null;
    lga: string | null;
    city: string | null;
    address: string | null;
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
    nin?: string | null;
    bvn?: string | null;
    ninVerified: boolean;
    bvnVerified: boolean;
    verificationStatus?: string | null;
    headline?: string | null;
    yearsExperience?: number | null;
    hourlyRate?: number | null;
    skills?: string | null;
  };
}

const NIGERIAN_STATES: Record<string, string[]> = {
  Abia: [
    "Aba North",
    "Aba South",
    "Arochukwu",
    "Bende",
    "Ikwuano",
    "Isiala Ngwa North",
    "Isiala Ngwa South",
    "Isuikwuato",
    "Obi Ngwa",
    "Ohafia",
    "Osisioma",
    "Ugwunagbo",
    "Ukwa East",
    "Ukwa West",
    "Umuahia North",
    "Umuahia South",
    "Umu Nneochi",
  ],
  Abuja: [
    "Abaji",
    "Bwari",
    "Gwagwalada",
    "Kuje",
    "Kwali",
    "Municipal Area Council (AMAC)",
  ],
  Adamawa: [
    "Demsa",
    "Fufure",
    "Ganye",
    "Gayuk",
    "Gombi",
    "Grie",
    "Hong",
    "Jada",
    "Lamurde",
    "Madagali",
    "Maiha",
    "Mayo Belwa",
    "Michika",
    "Mubi North",
    "Mubi South",
    "Numan",
    "Shelleng",
    "Song",
    "Toungo",
    "Yola North",
    "Yola South",
  ],
  AkwaIbom: [
    "Abak",
    "Eastern Obolo",
    "Eket",
    "Esit Eket",
    "Essien Udim",
    "Etim Ekpo",
    "Etinan",
    "Ibeno",
    "Ibesikpo Asutan",
    "Ibiono-Ibom",
    "Ika",
    "Ikono",
    "Ikot Abasi",
    "Ikot Ekpene",
    "Ini",
    "Itu",
    "Mbo",
    "Mkpat-Enin",
    "Nsit-Atai",
    "Nsit-Ibom",
    "Nsit-Ubium",
    "Obot Akara",
    "Okobo",
    "Onna",
    "Oron",
    "Oruk Anam",
    "Udung-Uko",
    "Ukanafun",
    "Uruan",
    "Urue-Offong/Oruko",
    "Uyo",
  ],
  Anambra: [
    "Aguata",
    "Anambra East",
    "Anambra West",
    "Anaocha",
    "Awka North",
    "Awka South",
    "Ayamelum",
    "Dunukofia",
    "Ekwusigo",
    "Idemili North",
    "Idemili South",
    "Ihiala",
    "Njikoka",
    "Nnewi North",
    "Nnewi South",
    "Ogbaru",
    "Onitsha North",
    "Onitsha South",
    "Orumba North",
    "Orumba South",
    "Oyi",
  ],
  Bauchi: [
    "Alkaleri",
    "Bauchi",
    "Bogoro",
    "Damban",
    "Darazo",
    "Dass",
    "Gamawa",
    "Ganjuwa",
    "Giade",
    "Itas/Gadau",
    "Jama'are",
    "Katagum",
    "Kirfi",
    "Misau",
    "Ningi",
    "Shira",
    "Tafawa Balewa",
    "Toro",
    "Warji",
    "Zaki",
  ],
  Bayelsa: [
    "Brass",
    "Ekeremor",
    "Kolokuma/Opokuma",
    "Nembe",
    "Ogbia",
    "Sagbama",
    "Southern Ijaw",
    "Yenagoa",
  ],
  Benue: [
    "Ado",
    "Agatu",
    "Apa",
    "Buruku",
    "Gboko",
    "Guma",
    "Gwer East",
    "Gwer West",
    "Katsina-Ala",
    "Konshisha",
    "Kwande",
    "Logo",
    "Makurdi",
    "Obi",
    "Ogbadibo",
    "Ohimini",
    "Oju",
    "Okpokwu",
    "Oturkpo",
    "Tarka",
    "Ukum",
    "Ushongo",
    "Vandeikya",
  ],
  Borno: [
    "Abadam",
    "Askira/Uba",
    "Bama",
    "Bayo",
    "Biu",
    "Chibok",
    "Damboa",
    "Dikwa",
    "Gubio",
    "Guzamala",
    "Gwoza",
    "Hawul",
    "Jere",
    "Kaga",
    "Kala/Balge",
    "Konduga",
    "Kukawa",
    "Kwaya Kusar",
    "Mafa",
    "Magumeri",
    "Maiduguri",
    "Marte",
    "Mobbar",
    "Monguno",
    "Ngala",
    "Nganzai",
    "Shani",
  ],
  CrossRiver: [
    "Abi",
    "Akamkpa",
    "Akpabuyo",
    "Bakassi",
    "Bekwarra",
    "Biase",
    "Boki",
    "Calabar Municipal",
    "Calabar South",
    "Etung",
    "Ikom",
    "Obanliku",
    "Obubra",
    "Obudu",
    "Odukpani",
    "Ogoja",
    "Yakuur",
    "Yala",
  ],
  Delta: [
    "Aniocha North",
    "Aniocha South",
    "Bomadi",
    "Burutu",
    "Ethiope East",
    "Ethiope West",
    "Ika North East",
    "Ika South",
    "Isoko North",
    "Isoko South",
    "Ndokwa East",
    "Ndokwa West",
    "Okpe",
    "Oshimili North",
    "Oshimili South",
    "Patani",
    "Sapele",
    "Udu",
    "Ughelli North",
    "Ughelli South",
    "Ukwuani",
    "Uvwie",
    "Warri North",
    "Warri South",
    "Warri South West",
  ],
  Ebonyi: [
    "Abakaliki",
    "Afikpo North",
    "Afikpo South",
    "Ebonyi",
    "Ezza North",
    "Ezza South",
    "Ikwo",
    "Ishielu",
    "Ivo",
    "Izzi",
    "Ohaozara",
    "Ohaukwu",
    "Onicha",
  ],
  Edo: [
    "Akoko-Edo",
    "Egor",
    "Esan Central",
    "Esan North-East",
    "Esan South-East",
    "Esan West",
    "Etsako Central",
    "Etsako East",
    "Etsako West",
    "Igueben",
    "Ikpoba Okha",
    "Orhionmwon",
    "Oredo",
    "Ovia North-East",
    "Ovia South-West",
    "Owan East",
    "Owan West",
    "Uhunmwonde",
  ],
  Ekiti: [
    "Ado Ekiti",
    "Efon",
    "Ekiti East",
    "Ekiti South-West",
    "Ekiti West",
    "Emure",
    "Gbonyin",
    "Ido Osi",
    "Ijero",
    "Ikere",
    "Ikole",
    "Ilejemeje",
    "Irepodun/Ifelodun",
    "Ise/Orun",
    "Moba",
    "Oye",
  ],
  Enugu: [
    "Aninri",
    "Awgu",
    "Enugu East",
    "Enugu North",
    "Enugu South",
    "Ezeagu",
    "Igbo Etiti",
    "Igbo Eze North",
    "Igbo Eze South",
    "Isi Uzo",
    "Nkanu East",
    "Nkanu West",
    "Nsukka",
    "Oji River",
    "Udenu",
    "Udi",
    "Uzo Uwani",
  ],
  Gombe: [
    "Akko",
    "Balanga",
    "Billiri",
    "Dukku",
    "Funakaye",
    "Gombe",
    "Kaltungo",
    "Kwami",
    "Nafada",
    "Shongom",
    "Yamaltu/Deba",
  ],
  Imo: [
    "Aboh Mbaise",
    "Ahiazu Mbaise",
    "Ehime Mbano",
    "Ezinihitte",
    "Ideato North",
    "Ideato South",
    "Ihitte/Uboma",
    "Ikeduru",
    "Isiala Mbano",
    "Isu",
    "Mbaitoli",
    "Ngor Okpala",
    "Njaba",
    "Nkwerre",
    "Nwangele",
    "Obowo",
    "Oguta",
    "Ohaji/Egbema",
    "Okigwe",
    "Orlu",
    "Orsu",
    "Oru East",
    "Oru West",
    "Owerri Municipal",
    "Owerri North",
    "Owerri West",
    "Unuimo",
  ],
  Jigawa: [
    "Auyo",
    "Babura",
    "Biriniwa",
    "Birnin Kudu",
    "Buji",
    "Dutse",
    "Gagarawa",
    "Garki",
    "Gumel",
    "Guri",
    "Gwaram",
    "Gwiwa",
    "Hadejia",
    "Jahun",
    "Kafin Hausa",
    "Kazaure",
    "Kiri Kasama",
    "Kiyawa",
    "Kaugama",
    "Maigatari",
    "Malam Madori",
    "Miga",
    "Ringim",
    "Roni",
    "Sule Tankarkar",
    "Taura",
    "Yankwashi",
  ],
  Kaduna: [
    "Birnin Gwari",
    "Chikun",
    "Giwa",
    "Igabi",
    "Ikara",
    "Jaba",
    "Jema'a",
    "Kachia",
    "Kaduna North",
    "Kaduna South",
    "Kagarko",
    "Kajuru",
    "Kaura",
    "Kauru",
    "Kubau",
    "Kudan",
    "Lere",
    "Makarfi",
    "Sabon Gari",
    "Sanga",
    "Soba",
    "Zangon Kataf",
    "Zaria",
  ],
  Kano: [
    "Ajingi",
    "Albasu",
    "Bagwai",
    "Bebeji",
    "Bichi",
    "Bunkure",
    "Dala",
    "Dambatta",
    "Dawakin Kudu",
    "Dawakin Tofa",
    "Doguwa",
    "Fagge",
    "Gabasawa",
    "Garko",
    "Garun Mallam",
    "Gaya",
    "Gezawa",
    "Gwale",
    "Gwarzo",
    "Kabo",
    "Kano Municipal",
    "Karaye",
    "Kibiya",
    "Kiru",
    "Kumbotso",
    "Kunchi",
    "Kura",
    "Madobi",
    "Makoda",
    "Minjibir",
    "Nasarawa",
    "Rano",
    "Rimin Gado",
    "Rogo",
    "Shanono",
    "Sumaila",
    "Takai",
    "Tarauni",
    "Tofa",
    "Tsanyawa",
    "Tudun Wada",
    "Ungogo",
    "Warawa",
    "Wudil",
  ],
  Katsina: [
    "Bakori",
    "Batagarawa",
    "Batsari",
    "Baure",
    "Bindawa",
    "Charanchi",
    "Dandume",
    "Danja",
    "Dan Musa",
    "Daura",
    "Dutsi",
    "Dutsin Ma",
    "Faskari",
    "Funtua",
    "Ingawa",
    "Jibia",
    "Kafur",
    "Kaita",
    "Kankara",
    "Kankia",
    "Katsina",
    "Kurfi",
    "Kusada",
    "Mai'Adua",
    "Malumfashi",
    "Mani",
    "Mashi",
    "Matazu",
    "Musawa",
    "Rimi",
    "Sabuwa",
    "Safana",
    "Sandamu",
    "Zango",
  ],
  Kebbi: [
    "Aleiro",
    "Arewa Dandi",
    "Argungu",
    "Augie",
    "Bagudo",
    "Birnin Kebbi",
    "Bunza",
    "Dandi",
    "Fakai",
    "Gwandu",
    "Jega",
    "Kalgo",
    "Koko/Besse",
    "Maiyama",
    "Ngaski",
    "Sakaba",
    "Shanga",
    "Suru",
    "Danko/Wasagu",
    "Yauri",
    "Zuru",
  ],
  Kogi: [
    "Adavi",
    "Ajaokuta",
    "Ankpa",
    "Bassa",
    "Dekina",
    "Ibaji",
    "Idah",
    "Igalamela Odolu",
    "Ijumu",
    "Kabba/Bunu",
    "Kogi",
    "Lokoja",
    "Mopa Muro",
    "Ofu",
    "Ogori/Magongo",
    "Okehi",
    "Okene",
    "Olamaboro",
    "Omala",
    "Yagba East",
    "Yagba West",
  ],
  Kwara: [
    "Asa",
    "Baruten",
    "Edu",
    "Ekiti",
    "Ifelodun",
    "Ilorin East",
    "Ilorin South",
    "Ilorin West",
    "Irepodun",
    "Isin",
    "Kaiama",
    "Moro",
    "Offa",
    "Oke Ero",
    "Oyun",
    "Pategi",
  ],
  Lagos: [
    "Agege",
    "Ajeromi-Ifelodun",
    "Alimosho",
    "Amuwo-Odofin",
    "Apapa",
    "Badagry",
    "Epe",
    "Eti Osa",
    "Ibeju-Lekki",
    "Ifako-Ijaiye",
    "Ikeja",
    "Ikorodu",
    "Kosofe",
    "Lagos Island",
    "Lagos Mainland",
    "Mushin",
    "Ojo",
    "Oshodi-Isolo",
    "Shomolu",
    "Surulere",
  ],
  Nasarawa: [
    "Akwanga",
    "Awe",
    "Doma",
    "Karu",
    "Keana",
    "Keffi",
    "Kokona",
    "Lafia",
    "Nasarawa",
    "Nasarawa Egon",
    "Obi",
    "Toto",
    "Wamba",
  ],
  Niger: [
    "Agaie",
    "Agwara",
    "Bida",
    "Borgu",
    "Bosso",
    "Chanchaga",
    "Edati",
    "Gbako",
    "Gurara",
    "Katcha",
    "Kontagora",
    "Lapai",
    "Lavun",
    "Magama",
    "Mariga",
    "Mashegu",
    "Mokwa",
    "Moya",
    "Paikoro",
    "Rafi",
    "Rijau",
    "Shiroro",
    "Suleja",
    "Tafa",
    "Wushishi",
  ],
  Ogun: [
    "Abeokuta North",
    "Abeokuta South",
    "Ado-Odo/Ota",
    "Ewekoro",
    "Ifo",
    "Ijebu East",
    "Ijebu North",
    "Ijebu North East",
    "Ijebu Ode",
    "Ikenne",
    "Imeko Afon",
    "Ipokia",
    "Obafemi Owode",
    "Odeda",
    "Odogbolu",
    "Ogun Waterside",
    "Remo North",
    "Shagamu",
    "Yewa North",
    "Yewa South",
  ],
  Ondo: [
    "Akoko North-East",
    "Akoko North-West",
    "Akoko South-West",
    "Akoko South-East",
    "Akure North",
    "Akure South",
    "Ese Odo",
    "Idanre",
    "Ifedore",
    "Ilaje",
    "Ile Oluji/Okeigbo",
    "Irele",
    "Odigbo",
    "Okitipupa",
    "Ondo East",
    "Ondo West",
    "Ose",
    "Owo",
  ],
  Osun: [
    "Atakunmosa East",
    "Atakunmosa West",
    "Aiyedaade",
    "Aiyedire",
    "Boluwaduro",
    "Boripe",
    "Ede North",
    "Ede South",
    "Ife Central",
    "Ife East",
    "Ife North",
    "Ife South",
    "Egbedore",
    "Ejigbo",
    "Ifedayo",
    "Ifelodun",
    "Ila",
    "Ilesa East",
    "Ilesa West",
    "Irepodun",
    "Irewole",
    "Isokan",
    "Iwo",
    "Obokun",
    "Odo Otin",
    "Ola Oluwa",
    "Olorunda",
    "Oriade",
    "Orolu",
    "Osogbo",
  ],
  Oyo: [
    "Afijio",
    "Akinyele",
    "Atiba",
    "Atisbo",
    "Egbeda",
    "Ibadan North",
    "Ibadan North-East",
    "Ibadan North-West",
    "Ibadan South-East",
    "Ibadan South-West",
    "Ibarapa Central",
    "Ibarapa East",
    "Ibarapa North",
    "Ido",
    "Irepo",
    "Iseyin",
    "Itesiwaju",
    "Iwajowa",
    "Ibarapa",
    "Ogbomosho North",
    "Ogbomosho South",
    "Ogo Oluwa",
    "Olorunsogo",
    "Oluyole",
    "Ona Ara",
    "Orelope",
    "Ori Ire",
    "Oyo East",
    "Oyo West",
    "Saki East",
    "Saki West",
    "Surulere",
  ],
  Plateau: [
    "Barkin Ladi",
    "Bassa",
    "Bokkos",
    "Jos East",
    "Jos North",
    "Jos South",
    "Kanam",
    "Kanke",
    "Langtang North",
    "Langtang South",
    "Mangu",
    "Mikang",
    "Pankshin",
    "Qua'an Pan",
    "Riyom",
    "Shendam",
    "Wase",
  ],
  Rivers: [
    "Abua/Odual",
    "Ahoada East",
    "Ahoada West",
    "Akuku-Toru",
    "Andoni",
    "Asari-Toru",
    "Bonny",
    "Degema",
    "Eleme",
    "Emuoha",
    "Etche",
    "Gokana",
    "Ikwerre",
    "Khana",
    "Obio/Akpor",
    "Ogba/Egbema/Ndoni",
    "Ogu/Bolo",
    "Okrika",
    "Omuma",
    "Opobo/Nkoro",
    "Oyigbo",
    "Port Harcourt",
    "Tai",
  ],
  Sokoto: [
    "Binji",
    "Bodinga",
    "Dange Shuni",
    "Gada",
    "Goronyo",
    "Gudu",
    "Gwadabawa",
    "Illela",
    "Isa",
    "Kebbe",
    "Kware",
    "Rabah",
    "Sabon Birni",
    "Shagari",
    "Silame",
    "Sokoto North",
    "Sokoto South",
    "Tambuwal",
    "Tangaza",
    "Tureta",
    "Wamako",
    "Wurno",
    "Yabo",
  ],
  Taraba: [
    "Ardo Kola",
    "Bali",
    "Donga",
    "Gashaka",
    "Gassol",
    "Ibi",
    "Jalingo",
    "Karim Lamido",
    "Kona",
    "Kurmi",
    "Lau",
    "Sardauna",
    "Takum",
    "Ussa",
    "Wukari",
    "Yorro",
    "Zing",
  ],
  Yobe: [
    "Bade",
    "Bursari",
    "Damaturu",
    "Fika",
    "Fune",
    "Geidam",
    "Gujba",
    "Gulani",
    "Jakusko",
    "Karasuwa",
    "Machina",
    "Nangere",
    "Nguru",
    "Potiskum",
    "Tarmuwa",
    "Yunusari",
    "Yusufari",
  ],
  Zamfara: [
    "Anka",
    "Bakura",
    "Birnin Magaji/Kiyaw",
    "Bukkuyum",
    "Bungudu",
    "Gummi",
    "Gusau",
    "Kaura Namoda",
    "Maradun",
    "Maru",
    "Shinkafi",
    "Talata Mafara",
    "Chafe",
    "Zurmi",
  ],
};

const NIGERIAN_BANKS = [
  "Access Bank",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "First City Monument Bank (FCMB)",
  "Globus Bank",
  "Guaranty Trust Bank (GTBank)",
  "Heritage Bank",
  "Jaiz Bank",
  "Keystone Bank",
  "Kuda Bank",
  "Lotus Bank",
  "Moniepoint MFB",
  "OPay Digital Services",
  "Optimus Bank",
  "Palmpay",
  "Parallex Bank",
  "Polaris Bank",
  "PremiumTrust Bank",
  "Providus Bank",
  "Rubies Bank",
  "Signature Bank",
  "Stanbic IBTC Bank",
  "Standard Chartered Bank",
  "Sterling Bank",
  "SunTrust Bank",
  "TAJBank",
  "Titan Trust Bank",
  "Union Bank of Nigeria",
  "United Bank for Africa (UBA)",
  "Unity Bank",
  "VFD Microfinance Bank",
  "Wema Bank / ALAT",
  "Zenith Bank",
];

export function SettingsClient({ user, profile }: SettingsClientProps) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "payout" | "notifications" | "security" | "verification"
  >("profile");
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile & Trade Form States
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [headline, setHeadline] = useState(profile.headline || "");
  const [hourlyRate, setHourlyRate] = useState<string>(
    profile.hourlyRate ? String(profile.hourlyRate) : "",
  );
  const [yearsExperience, setYearsExperience] = useState<string>(
    profile.yearsExperience !== null && profile.yearsExperience !== undefined
      ? String(profile.yearsExperience)
      : "",
  );
  const [skills, setSkills] = useState(profile.skills || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [selectedState, setSelectedState] = useState(profile.state || "Lagos");
  const [selectedLga, setSelectedLga] = useState(profile.lga || "");
  const [city, setCity] = useState(profile.city || "");
  const [address, setAddress] = useState(profile.address || "");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user.image || null,
  );

  // Verification Form States
  const [ninInput, setNinInput] = useState(profile.nin || "");
  const [bvnInput, setBvnInput] = useState(profile.bvn || "");

  // Payout Form States
  const [bankName, setBankName] = useState(profile.bankName || "Zenith Bank");
  const [accountNumber, setAccountNumber] = useState(
    profile.accountNumber || "",
  );
  const [accountName, setAccountName] = useState(profile.accountName || "");

  // Notification States
  const [emailTaskAlerts, setEmailTaskAlerts] = useState(true);
  const [emailOffers, setEmailOffers] = useState(true);
  const [emailEscrow, setEmailEscrow] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);

  // Security Form States
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Feedback states
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const availableLgas = NIGERIAN_STATES[selectedState] || [];

  /**
   * Client-side canvas compression: Resizes image to max 800x800 and compresses
   * to high-quality JPEG data URL (~50-80KB) so image saves synchronously to both DB tables.
   */
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_DIM = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_DIM) {
              height *= MAX_DIM / width;
              width = MAX_DIM;
            }
          } else {
            if (height > MAX_DIM) {
              width *= MAX_DIM / height;
              height = MAX_DIM;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(event.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
          resolve(compressedDataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setStatusMessage({
          type: "error",
          text: "Image file exceeds 8MB. Please choose a smaller photo.",
        });
        return;
      }
      try {
        const compressed = await compressImage(file);
        setAvatarPreview(compressed);
        setStatusMessage({
          type: "success",
          text: "Photo selected. Click 'Save Profile Changes' below to apply.",
        });
      } catch {
        setStatusMessage({
          type: "error",
          text: "Could not process image. Please try another photo.",
        });
      }
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const formData = new FormData();
    formData.append("name", name);
    formData.append("phone", phone);
    formData.append("headline", headline);
    formData.append("hourlyRate", hourlyRate);
    formData.append("yearsExperience", yearsExperience);
    formData.append("skills", skills);
    formData.append("bio", bio);
    formData.append("state", selectedState);
    formData.append("lga", selectedLga);
    formData.append("city", city);
    formData.append("address", address);

    if (avatarPreview) {
      formData.append("avatarUrl", avatarPreview);
    }

    startTransition(async () => {
      const res = await updateProfileSettingsAction(null, formData);
      if (res?.error) {
        setStatusMessage({ type: "error", text: res.error });
      } else if (res?.success) {
        setStatusMessage({
          type: "success",
          text:
            res.message || "Profile and trade details updated successfully.",
        });
      }
    });
  };

  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const cleanNin = ninInput.replace(/\D/g, "");
    const cleanBvn = bvnInput.replace(/\D/g, "");

    if (cleanNin.length !== 11) {
      setStatusMessage({
        type: "error",
        text: "National Identity Number (NIN) must be exactly 11 digits.",
      });
      return;
    }

    if (cleanBvn.length !== 11) {
      setStatusMessage({
        type: "error",
        text: "Bank Verification Number (BVN) must be exactly 11 digits.",
      });
      return;
    }

    const formData = new FormData();
    formData.append("nin", cleanNin);
    formData.append("bvn", cleanBvn);

    startTransition(async () => {
      const res = await submitVerificationAction(null, formData);
      if (res?.error) {
        setStatusMessage({ type: "error", text: res.error });
      } else if (res?.success) {
        setStatusMessage({
          type: "success",
          text: res.message || "Documents submitted for admin review.",
        });
      }
    });
  };

  const handlePayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    const formData = new FormData();
    formData.append("bankName", bankName);
    formData.append("accountNumber", accountNumber);
    formData.append("accountName", accountName);
    startTransition(async () => {
      const res = await updatePayoutSettingsAction(null, formData);
      if (res?.error) {
        setStatusMessage({ type: "error", text: res.error });
      } else if (res?.success) {
        setStatusMessage({
          type: "success",
          text: res.message || "Bank payout details saved.",
        });
      }
    });
  };

  const handleNotificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    const formData = new FormData();
    formData.append("emailTaskAlerts", String(emailTaskAlerts));
    formData.append("emailOffers", String(emailOffers));
    formData.append("emailEscrow", String(emailEscrow));
    formData.append("smsAlerts", String(smsAlerts));
    startTransition(async () => {
      const res = await updateNotificationSettingsAction(null, formData);
      if (res?.error) {
        setStatusMessage({ type: "error", text: res.error });
      } else if (res?.success) {
        setStatusMessage({
          type: "success",
          text: res.message || "Notification preferences updated.",
        });
      }
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    if (newPassword.length < 8) {
      setStatusMessage({
        type: "error",
        text: "New password must be at least 8 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }
    const formData = new FormData();
    formData.append("currentPassword", currentPassword);
    formData.append("newPassword", newPassword);
    formData.append("confirmPassword", confirmPassword);
    startTransition(async () => {
      const res = await updatePasswordAction(null, formData);
      if (res?.error) {
        setStatusMessage({ type: "error", text: res.error });
      } else if (res?.success) {
        setStatusMessage({
          type: "success",
          text: res.message || "Password updated successfully.",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    });
  };

  const isFullyVerified = Boolean(profile.ninVerified && profile.bvnVerified);
  const isPendingVerification =
    !isFullyVerified &&
    (profile.verificationStatus === "pending" || Boolean(profile.nin));

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16 antialiased dark:bg-navy-950 dark:text-slate-100">
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Header Title */}
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Sparkles className="h-3 w-3" />
              <span>Artisan Account & Profile Settings</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Settings & Preferences
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Manage your personal info, trade bio, starting rate, bank
              settlement account, and identity verification.
            </p>
          </div>
        </div>

        {/* Status Alerts */}
        {statusMessage && (
          <div
            className={`mb-6 flex items-start gap-2.5 rounded-xl border p-4 text-xs font-semibold ${
              statusMessage.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
                : "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Navigation Sidebar (4 Cols) */}
          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-navy-800 dark:bg-navy-900 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("profile");
                  setStatusMessage(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "profile"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                }`}
              >
                <User className="h-4 w-4 text-emerald-600" />
                <span className="flex-1 text-left">Personal & Trade Info</span>
                {activeTab === "profile" && <Check className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("verification");
                  setStatusMessage(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "verification"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                }`}
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span className="flex-1 text-left">NIN & BVN Verification</span>
                {isFullyVerified ? (
                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Verified
                  </span>
                ) : isPendingVerification ? (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Pending
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("payout");
                  setStatusMessage(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "payout"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                }`}
              >
                <Building2 className="h-4 w-4 text-emerald-600" />
                <span className="flex-1 text-left">
                  Bank Settlement Account
                </span>
                {activeTab === "payout" && <Check className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("notifications");
                  setStatusMessage(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "notifications"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                }`}
              >
                <Bell className="h-4 w-4 text-emerald-600" />
                <span className="flex-1 text-left">
                  Notification Preferences
                </span>
                {activeTab === "notifications" && (
                  <Check className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("security");
                  setStatusMessage(null);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "security"
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
                }`}
              >
                <Shield className="h-4 w-4 text-emerald-600" />
                <span className="flex-1 text-left">Password & Security</span>
                {activeTab === "security" && <Check className="h-3.5 w-3.5" />}
              </button>
            </div>

            {/* Privacy & Escrow Guarantee Box */}
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800/40 dark:bg-emerald-950/30">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Privacy & Verified Escrow</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300">
                Your physical street address and house number are strictly
                masked for safety. Only your Local Government Area (LGA) and
                State appear publicly to clients.
              </p>
            </div>
          </aside>

          {/* Form Content Area (8 Cols) */}
          <main className="lg:col-span-8">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-navy-800 dark:bg-navy-900">
              {/* TAB 1: PROFILE & TRADE */}
              {activeTab === "profile" && (
                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Personal & Professional Trade Profile
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Configure your public artisan listing, starting rate,
                      years of experience, and location.
                    </p>
                  </div>

                  {/* Profile Photo Uploader */}
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-500/30 bg-emerald-50 text-xl font-bold text-emerald-800 shadow-xs dark:border-emerald-500/20 dark:bg-navy-800 dark:text-emerald-200">
                      {avatarPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarPreview}
                          alt={name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{name ? name.charAt(0).toUpperCase() : "U"}</span>
                      )}
                    </div>
                    <div className="space-y-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png, image/jpeg, image/webp"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200 cursor-pointer"
                        >
                          <Camera className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Change Photo</span>
                        </button>
                        {avatarPreview && (
                          <button
                            type="button"
                            onClick={() => setAvatarPreview(null)}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        High-resolution JPG, PNG or WebP. Auto-compressed for
                        fast rendering across directory & detail pages.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="full-name"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Full Name
                      </label>
                      <input
                        id="full-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jane Smith"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    {/* Email (Readonly) */}
                    <div>
                      <label
                        htmlFor="email-address"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Email Address (Verified)
                      </label>
                      <input
                        id="email-address"
                        type="email"
                        disabled
                        value={user.email}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-500 focus:outline-hidden dark:border-navy-800 dark:bg-navy-950 dark:text-slate-400"
                      />
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label
                        htmlFor="phone-number"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Phone Number (Calls / WhatsApp)
                      </label>
                      <input
                        id="phone-number"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 08012345678"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    {/* Trade Headline */}
                    <div>
                      <label
                        htmlFor="headline-input"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Professional Trade Headline
                      </label>
                      <input
                        id="headline-input"
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="e.g. Certified Inverter & Solar Installation Specialist"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    {/* Starting / Base Hourly Rate */}
                    <div>
                      <label
                        htmlFor="hourly-rate"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Starting / Base Rate (₦ / hour or project)
                      </label>
                      <div className="relative mt-1.5">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-bold text-slate-500">
                          ₦
                        </span>
                        <input
                          id="hourly-rate"
                          type="number"
                          min={0}
                          step={100}
                          value={hourlyRate}
                          onChange={(e) => setHourlyRate(e.target.value)}
                          placeholder="e.g. 15000 (Leave blank for 'Quote on Request')"
                          className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-8 pr-3 text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        1:1 Whole Naira. Leave blank to show &quot;Custom
                        Quote&quot; or &quot;Quote on Request&quot;.
                      </p>
                    </div>

                    {/* Years of Experience */}
                    <div>
                      <label
                        htmlFor="years-experience"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Years of Work Experience
                      </label>
                      <input
                        id="years-experience"
                        type="number"
                        min={0}
                        max={60}
                        value={yearsExperience}
                        onChange={(e) => setYearsExperience(e.target.value)}
                        placeholder="e.g. 5"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Displayed on your public artisan badge (e.g. &quot;5 yrs
                        exp&quot;).
                      </p>
                    </div>

                    {/* Trade Skills */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="skills-input"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Key Skills & Specializations (Comma Separated)
                      </label>
                      <input
                        id="skills-input"
                        type="text"
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        placeholder="e.g. Electrical Wiring, Inverter Setup, Fault Finding, Conduit Piping"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    {/* State Selector */}
                    <div>
                      <label
                        htmlFor="state-select"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        State (Nigeria)
                      </label>
                      <select
                        id="state-select"
                        value={selectedState}
                        onChange={(e) => {
                          const newState = e.target.value;
                          setSelectedState(newState);
                          setSelectedLga(NIGERIAN_STATES[newState]?.[0] || "");
                        }}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white cursor-pointer"
                      >
                        {Object.keys(NIGERIAN_STATES).map((st) => (
                          <option key={st} value={st}>
                            {st} State
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Local Government Area (LGA) */}
                    <div>
                      <label
                        htmlFor="lga-select"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Local Government Area (LGA)
                      </label>
                      <select
                        id="lga-select"
                        value={selectedLga}
                        onChange={(e) => setSelectedLga(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white cursor-pointer"
                      >
                        <option value="">Select your LGA</option>
                        {availableLgas.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* City / Area / Town */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="city-area"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Town / Area / Neighborhood
                      </label>
                      <input
                        id="city-area"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Ikeja, Surulere, Gwarinpa, Trans Amadi"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Street Address (Masked Privately) */}
                  <div>
                    <label
                      htmlFor="street-address"
                      className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      Physical Workshop / Residential Address (Private & Masked)
                    </label>
                    <input
                      id="street-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 14 Ogunlana Drive, Surulere"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Kept private for safety. Clients will only see your LGA
                      and State (e.g. &quot;Surulere, Lagos State&quot;).
                    </p>
                  </div>

                  {/* Artisan Bio / Overview */}
                  <div>
                    <label
                      htmlFor="bio-text"
                      className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      Professional Bio & Experience Summary
                    </label>
                    <textarea
                      id="bio-text"
                      rows={4}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Detail your vocational training, major projects executed, equipment owned, and why clients should hire you..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <span>Save Profile Changes</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: VERIFICATION (NIN / BVN) */}
              {activeTab === "verification" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Identity & Trust Verification
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Task 4 Cash requires manual compliance review of
                      government IDs to protect customers and escrow
                      transactions.
                    </p>
                  </div>

                  {/* Status Banner */}
                  {isFullyVerified ? (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/40">
                      <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span>Account Verified by Task 4 Cash Compliance</span>
                      </div>
                      <p className="mt-1 text-xs text-emerald-800/90 dark:text-emerald-300">
                        Your National Identity Number (NIN) and Bank
                        Verification Number (BVN) have been verified. The green
                        &quot;NIN Verified&quot; badge is active on your
                        profile.
                      </p>
                    </div>
                  ) : isPendingVerification ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800/40 dark:bg-amber-950/40">
                      <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                        <Clock className="h-4 w-4 text-amber-600" />
                        <span>
                          Under Compliance Review (Pending Admin Verification)
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300">
                        Your credentials have been received and are in the queue
                        for manual admin verification. Your public profile
                        displays an amber &quot;Pending Verification&quot; badge
                        until approved.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-navy-700 dark:bg-navy-950/60">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                        <HelpCircle className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                        <span>Verification Application Required</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        Submit your 11-digit NIN and BVN below. Once submitted,
                        your profile will be sent to the compliance admin team
                        for approval.
                      </p>
                    </div>
                  )}

                  {/* Submission Form */}
                  <form
                    onSubmit={handleVerificationSubmit}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* NIN Field */}
                      <div>
                        <label
                          htmlFor="nin-input"
                          className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          11-Digit National Identity Number (NIN)
                        </label>
                        <input
                          id="nin-input"
                          type="text"
                          maxLength={11}
                          required
                          value={ninInput}
                          onChange={(e) =>
                            setNinInput(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="e.g. 12345678901"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 font-mono text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          {profile.ninVerified ? (
                            <span className="font-bold text-emerald-600">
                              ✓ Verified with NIMC
                            </span>
                          ) : isPendingVerification ? (
                            <span className="font-bold text-amber-600">
                              ⏳ Pending Admin Approval
                            </span>
                          ) : (
                            "Must be exactly 11 numeric digits"
                          )}
                        </p>
                      </div>

                      {/* BVN Field */}
                      <div>
                        <label
                          htmlFor="bvn-input"
                          className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          11-Digit Bank Verification Number (BVN)
                        </label>
                        <input
                          id="bvn-input"
                          type="text"
                          maxLength={11}
                          required
                          value={bvnInput}
                          onChange={(e) =>
                            setBvnInput(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="e.g. 22233344455"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 font-mono text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          {profile.bvnVerified ? (
                            <span className="font-bold text-emerald-600">
                              ✓ Verified with NIBSS
                            </span>
                          ) : isPendingVerification ? (
                            <span className="font-bold text-amber-600">
                              ⏳ Pending Admin Approval
                            </span>
                          ) : (
                            "Used strictly to verify account name match"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting to Admin...</span>
                          </>
                        ) : (
                          <span>Submit Credentials for Review</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: BANK PAYOUT ACCOUNT */}
              {activeTab === "payout" && (
                <form onSubmit={handlePayoutSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Bank Settlement & Escrow Payouts
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      When your completed tasks are signed off by the customer,
                      your earnings are wired directly to this account.
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800/40 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                      <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Instant NIP Settlement</span>
                    </div>
                    <p className="mt-1 text-[11px] text-emerald-800/90 dark:text-emerald-300">
                      All Nigerian commercial banks and licensed digital banks
                      (Kuda, Moniepoint, OPay, Palmpay) are supported.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Bank Selection */}
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="bank-name"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Destination Bank
                      </label>
                      <select
                        id="bank-name"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white cursor-pointer"
                      >
                        {NIGERIAN_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Account Number */}
                    <div>
                      <label
                        htmlFor="account-number"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        10-Digit NUBAN Account Number
                      </label>
                      <input
                        id="account-number"
                        type="text"
                        maxLength={10}
                        required
                        value={accountNumber}
                        onChange={(e) =>
                          setAccountNumber(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="e.g. 0123456789"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 font-mono text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    {/* Account Holder Name */}
                    <div>
                      <label
                        htmlFor="account-name"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Registered Account Name
                      </label>
                      <input
                        id="account-name"
                        type="text"
                        required
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="e.g. JANE SMITH"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-bold uppercase text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Saving Account...</span>
                        </>
                      ) : (
                        <span>Save Settlement Account</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 4: NOTIFICATIONS */}
              {activeTab === "notifications" && (
                <form onSubmit={handleNotificationSubmit} className="space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Alerts & Email Channels
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Control how Task 4 Cash alerts you about new task matches,
                      submitted proposals, and escrow payouts.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5 hover:bg-slate-50 dark:border-navy-700 dark:hover:bg-navy-950/60 cursor-pointer">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          New Task Matches in My Area
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Receive email notifications when customers post tasks
                          matching your trade skills in your LGA/State.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailTaskAlerts}
                        onChange={(e) => setEmailTaskAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-navy-700 dark:bg-navy-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5 hover:bg-slate-50 dark:border-navy-700 dark:hover:bg-navy-950/60 cursor-pointer">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Offer & Bid Status Updates
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Notifies you when customers accept, review, or message
                          you about your submitted quotes.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailOffers}
                        onChange={(e) => setEmailOffers(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-navy-700 dark:bg-navy-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5 hover:bg-slate-50 dark:border-navy-700 dark:hover:bg-navy-950/60 cursor-pointer">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Escrow Payment & Settlement Releases
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Instant notifications whenever funds are funded into
                          escrow or wired to your bank.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailEscrow}
                        onChange={(e) => setEmailEscrow(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-navy-700 dark:bg-navy-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5 hover:bg-slate-50 dark:border-navy-700 dark:hover:bg-navy-950/60 cursor-pointer">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          SMS Instant Updates
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Receive direct text messages for urgent task hires and
                          sign-off verification codes.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={smsAlerts}
                        onChange={(e) => setSmsAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-navy-700 dark:bg-navy-900 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Saving Preferences...</span>
                        </>
                      ) : (
                        <span>Save Preferences</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 5: PASSWORD & SECURITY */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Password & Account Security
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Keep your Task 4 Cash credentials secure to protect your
                      escrow earnings.
                    </p>
                  </div>

                  <form
                    onSubmit={handlePasswordSubmit}
                    autoComplete="off"
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="security-current-password"
                        className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                      >
                        Current Password
                      </label>
                      <input
                        id="security-current-password"
                        name="currentPassword"
                        type={showPassword ? "text" : "password"}
                        autoComplete="off"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="security-new-password"
                          className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          New Password
                        </label>
                        <input
                          id="security-new-password"
                          name="newPassword"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 8 characters"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="security-confirm-password"
                          className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="security-confirm-password"
                          name="confirmPassword"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden dark:border-navy-700 dark:bg-navy-950 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 cursor-pointer"
                      >
                        {showPassword ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hide Passwords</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Show Passwords</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Updating Password...</span>
                          </>
                        ) : (
                          <span>Update Password</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default SettingsClient;
