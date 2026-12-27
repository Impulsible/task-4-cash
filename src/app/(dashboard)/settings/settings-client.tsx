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
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Check,
  Clock,
  Briefcase,
  HelpCircle,
  ChevronDown,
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

type SettingsTab = "profile" | "verification" | "payout" | "notifications" | "security";

export function SettingsClient({ user, profile }: SettingsClientProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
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
          text: res.message || "Profile and trade details updated successfully.",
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

  const navItems = [
    {
      id: "profile" as SettingsTab,
      label: "Personal & Trade Info",
      shortLabel: "Profile",
      icon: User,
    },
    {
      id: "verification" as SettingsTab,
      label: "NIN & BVN Verification",
      shortLabel: "ID Verify",
      icon: ShieldCheck,
      badge: isFullyVerified ? "Verified" : isPendingVerification ? "Pending" : null,
    },
    {
      id: "payout" as SettingsTab,
      label: "Bank Settlement Account",
      shortLabel: "Bank & Payout",
      icon: Building2,
    },
    {
      id: "notifications" as SettingsTab,
      label: "Notification Preferences",
      shortLabel: "Alerts",
      icon: Bell,
    },
    {
      id: "security" as SettingsTab,
      label: "Password & Security",
      shortLabel: "Security",
      icon: Shield,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16 antialiased dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-4 sm:pt-6">
        {/* Header Title */}
        <div className="mb-4 sm:mb-6 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300 w-fit">
            <Sparkles className="h-3 w-3" />
            <span>Artisan Account & Settings</span>
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Settings & Preferences
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Manage your personal info, trade bio, starting rate, bank settlement account, and identity verification.
          </p>
        </div>

        {/* Status Alerts */}
        {statusMessage && (
          <div
            role="alert"
            className={`mb-4 sm:mb-6 flex items-start gap-2.5 rounded-2xl border p-3.5 sm:p-4 text-xs sm:text-sm font-semibold shadow-xs animate-in fade-in-50 duration-200 ${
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
            <span className="flex-1 leading-relaxed">{statusMessage.text}</span>
          </div>
        )}

        {/* Mobile Horizontal Scrollable Tab Bar (Visible on mobile/tablet) */}
        <div className="lg:hidden mb-4 -mx-3.5 px-3.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs min-w-max">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setStatusMessage(null);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-10.5 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.shortLabel}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        isActive
                          ? "bg-emerald-800 text-white"
                          : tab.badge === "Verified"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 lg:items-start">
          {/* Desktop Navigation Sidebar (4 Cols, Hidden on small screens) */}
          <aside className="hidden lg:block lg:col-span-4 space-y-4">
            <nav className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-1">
              {navItems.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusMessage(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-xs font-bold transition-all cursor-pointer min-h-11 ${
                      isActive
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="flex-1 text-left">{tab.label}</span>
                    {tab.badge ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tab.badge === "Verified"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : isActive ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Privacy & Escrow Guarantee Box */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800/40 dark:bg-emerald-950/30">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Privacy & Verified Escrow</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300">
                Your physical street address and house number are strictly masked for safety. Only your Local Government Area (LGA) and State appear publicly to clients.
              </p>
            </div>
          </aside>

          {/* Form Content Area (8 Cols) */}
          <main className="lg:col-span-8">
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              {/* TAB 1: PROFILE & TRADE */}
              {activeTab === "profile" && (
                <form onSubmit={handleProfileSubmit} className="space-y-5 sm:space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
                    <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Personal & Professional Trade Profile
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Configure your public artisan listing, starting rate, years of experience, and location.
                    </p>
                  </div>

                  {/* Profile Photo Uploader */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                    <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-emerald-500/30 bg-emerald-50 text-2xl font-bold text-emerald-800 shadow-xs dark:border-emerald-500/20 dark:bg-slate-800 dark:text-emerald-200">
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

                    <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png, image/jpeg, image/webp"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer min-h-10"
                        >
                          <Camera className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Change Photo</span>
                        </button>
                        {avatarPreview && (
                          <button
                            type="button"
                            onClick={() => setAvatarPreview(null)}
                            className="rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer min-h-10"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        High-resolution JPG, PNG or WebP. Auto-compressed for fast rendering across Lagos directories.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                    {/* Full Name */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="full-name"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="full-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jane Smith"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Email (Readonly) */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="email-address"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Email Address (Verified)
                      </label>
                      <div className="relative">
                        <input
                          id="email-address"
                          type="email"
                          disabled
                          value={user.email}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 py-2.5 pl-3.5 pr-10 text-base sm:text-sm font-semibold text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="phone-number"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Phone Number (WhatsApp Active)
                      </label>
                      <div className="relative">
                        <input
                          id="phone-number"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 08012345678"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 pl-3.5 pr-10 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Trade Headline */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="headline-input"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Professional Trade Headline
                      </label>
                      <input
                        id="headline-input"
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="e.g. Certified Inverter & Solar Installation Specialist"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Starting / Base Hourly Rate */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="hourly-rate"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Starting / Base Rate (₦)
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs font-bold text-slate-500">
                          ₦
                        </span>
                        <input
                          id="hourly-rate"
                          type="number"
                          min={0}
                          step={100}
                          value={hourlyRate}
                          onChange={(e) => setHourlyRate(e.target.value)}
                          placeholder="e.g. 15000"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 pl-8 pr-3.5 text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Leave blank for &quot;Quote on Request&quot;.
                      </p>
                    </div>

                    {/* Years of Experience */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="years-experience"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Trade Skills */}
                    <div className="sm:col-span-2 space-y-1.5">
                      <label
                        htmlFor="skills-input"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Key Skills & Specializations (Comma Separated)
                      </label>
                      <input
                        id="skills-input"
                        type="text"
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        placeholder="e.g. Electrical Wiring, Inverter Setup, Fault Finding, Conduit Piping"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* State Selector */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="state-select"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        State (Nigeria)
                      </label>
                      <div className="relative">
                        <select
                          id="state-select"
                          value={selectedState}
                          onChange={(e) => {
                            const newState = e.target.value;
                            setSelectedState(newState);
                            setSelectedLga(NIGERIAN_STATES[newState]?.[0] || "");
                          }}
                          className="w-full appearance-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 pl-3.5 pr-10 text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          {Object.keys(NIGERIAN_STATES).map((st) => (
                            <option key={st} value={st}>
                              {st} State
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Local Government Area (LGA) */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="lga-select"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Local Government Area (LGA)
                      </label>
                      <div className="relative">
                        <select
                          id="lga-select"
                          value={selectedLga}
                          onChange={(e) => setSelectedLga(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 pl-3.5 pr-10 text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="">Select your LGA</option>
                          {availableLgas.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none text-slate-400">
                          <MapPin className="w-3.5 h-3.5" />
                          <ChevronDown className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>

                    {/* City / Area / Town */}
                    <div className="sm:col-span-2 space-y-1.5">
                      <label
                        htmlFor="city-area"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Town / Area / Neighborhood
                      </label>
                      <input
                        id="city-area"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Ikeja, Surulere, Gwarinpa, Trans Amadi"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Street Address (Masked Privately) */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="street-address"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Physical Workshop / Residential Address (Private & Masked)
                    </label>
                    <input
                      id="street-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 14 Ogunlana Drive, Surulere"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-[11px] text-slate-400">
                      Kept private for safety. Clients will only see your LGA and State.
                    </p>
                  </div>

                  {/* Artisan Bio / Overview */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="bio-text"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      Professional Bio & Experience Summary
                    </label>
                    <textarea
                      id="bio-text"
                      rows={4}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Detail your vocational training, major projects executed, equipment owned, and why clients should hire you..."
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 text-base sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-25"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-xs sm:text-sm font-black text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 cursor-pointer min-h-12"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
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
                <div className="space-y-5 sm:space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
                    <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Identity & Trust Verification
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Task 4 Cash requires manual compliance review of government IDs to protect customers and escrow transactions.
                    </p>
                  </div>

                  {/* Status Banner */}
                  {isFullyVerified ? (
                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/40">
                      <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Account Verified by Task 4 Cash Compliance</span>
                      </div>
                      <p className="mt-1 text-xs text-emerald-800/90 dark:text-emerald-300 leading-relaxed">
                        Your National Identity Number (NIN) and Bank Verification Number (BVN) have been verified. The green &quot;NIN Verified&quot; badge is active on your profile.
                      </p>
                    </div>
                  ) : isPendingVerification ? (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800/40 dark:bg-amber-950/40">
                      <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                        <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>Under Compliance Review (Pending Admin Verification)</span>
                      </div>
                      <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300 leading-relaxed">
                        Your credentials have been received and are in the queue for manual admin verification. Your public profile displays an amber &quot;Pending Verification&quot; badge until approved.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                        <HelpCircle className="h-4 w-4 text-slate-600 dark:text-slate-400 shrink-0" />
                        <span>Verification Application Required</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Submit your 11-digit NIN and BVN below. Once submitted, your profile will be sent to the compliance admin team for approval.
                      </p>
                    </div>
                  )}

                  {/* Submission Form */}
                  <form onSubmit={handleVerificationSubmit} className="space-y-4 sm:space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* NIN Field */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="nin-input"
                          className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 font-mono text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <p className="text-[11px] text-slate-400">
                          {profile.ninVerified ? (
                            <span className="font-bold text-emerald-600">✓ Verified with NIMC</span>
                          ) : isPendingVerification ? (
                            <span className="font-bold text-amber-600">⏳ Pending Admin Approval</span>
                          ) : (
                            "Must be exactly 11 numeric digits"
                          )}
                        </p>
                      </div>

                      {/* BVN Field */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="bvn-input"
                          className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 font-mono text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <p className="text-[11px] text-slate-400">
                          {profile.bvnVerified ? (
                            <span className="font-bold text-emerald-600">✓ Verified with NIBSS</span>
                          ) : isPendingVerification ? (
                            <span className="font-bold text-amber-600">⏳ Pending Admin Approval</span>
                          ) : (
                            "Used strictly to verify account name match"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-end pt-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-xs sm:text-sm font-black text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 cursor-pointer min-h-12"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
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
                <form onSubmit={handlePayoutSubmit} className="space-y-5 sm:space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
                    <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Bank Settlement & Escrow Payouts
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      When your completed tasks are signed off by the customer, your earnings are wired directly to this account.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800/40 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
                      <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Instant NIP Settlement</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-emerald-800/90 dark:text-emerald-300">
                      All Nigerian commercial banks and licensed digital banks (Kuda, Moniepoint, OPay, Palmpay) are supported.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                    {/* Bank Selection */}
                    <div className="sm:col-span-2 space-y-1.5">
                      <label
                        htmlFor="bank-name"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        Destination Bank
                      </label>
                      <div className="relative">
                        <select
                          id="bank-name"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 pl-3.5 pr-10 text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          {NIGERIAN_BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Account Number */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="account-number"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 font-mono text-base sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Account Holder Name */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="account-name"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-bold uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-xs sm:text-sm font-black text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 cursor-pointer min-h-12"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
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
                <form onSubmit={handleNotificationSubmit} className="space-y-5 sm:space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
                    <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Alerts & Email Channels
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Control how Task 4 Cash alerts you about new task matches, submitted proposals, and escrow payouts.
                    </p>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          New Task Matches in My Area
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Receive email notifications when customers post tasks matching your trade skills in your LGA/State.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailTaskAlerts}
                        onChange={(e) => setEmailTaskAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          Offer & Bid Status Updates
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Notifies you when customers accept, review, or message you about your submitted quotes.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailOffers}
                        onChange={(e) => setEmailOffers(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          Escrow Payment & Settlement Releases
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Instant notifications whenever funds are funded into escrow or wired to your bank.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={emailEscrow}
                        onChange={(e) => setEmailEscrow(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 sm:p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          SMS Instant Updates
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Receive direct text messages for urgent task hires and sign-off verification codes.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={smsAlerts}
                        onChange={(e) => setSmsAlerts(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end pt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-xs sm:text-sm font-black text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 cursor-pointer min-h-12"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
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
                <div className="space-y-5 sm:space-y-6">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
                    <h2 className="text-sm sm:text-base lg:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      Password & Account Security
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Keep your Task 4 Cash credentials secure to protect your escrow earnings.
                    </p>
                  </div>

                  <form
                    onSubmit={handlePasswordSubmit}
                    autoComplete="off"
                    className="space-y-4 sm:space-y-5"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="security-current-password"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="security-new-password"
                          className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="security-confirm-password"
                          className="block text-xs font-bold text-slate-700 dark:text-slate-300"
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
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 py-2.5 px-3.5 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 cursor-pointer min-h-8"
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

                    <div className="flex flex-col sm:flex-row justify-end pt-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-xs sm:text-sm font-black text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-50 cursor-pointer min-h-12"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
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