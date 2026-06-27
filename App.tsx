import React, { useState, useMemo, useEffect } from "react";
import { 
  FileText, 
  ArrowRight, 
  RotateCcw, 
  HelpCircle, 
  TrendingUp, 
  Trash2, 
  Plus, 
  Sparkles, 
  AlertCircle, 
  Check, 
  ShoppingBag, 
  Coins, 
  Globe, 
  Edit3,
  Receipt,
  Download,
  Upload,
  Image as ImageIcon,
  X
} from "lucide-react";
import { SAMPLE_RECEIPTS, SampleReceipt } from "./samples";
import { ReceiptItem, ReceiptData, CategoryType, CATEGORIES } from "./types";
import { getDisplayStoreName } from "./utils";

export default function App() {
  // Application State
  const [receiptText, setReceiptText] = useState<string>("");
  const [receiptImage, setReceiptImage] = useState<string | null>(null); // base64 string
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<string>("");
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [showExtractedText, setShowExtractedText] = useState<boolean>(false);
  
  // Results State
  const [parsedData, setParsedData] = useState<ReceiptData | null>(null);
  const [customItems, setCustomItems] = useState<ReceiptItem[]>([]);
  const [storeName, setStoreName] = useState<string>("");
  const [receiptDate, setReceiptDate] = useState<string>("");
  
  // Settings State
  const [exchangeRate, setExchangeRate] = useState<number>(108); // JPY to IDR fallback
  const [isLiveRate, setIsLiveRate] = useState<boolean>(false);
  const [taxRate, setTaxRate] = useState<number>(8); // 8% Default Japanese consumption tax on foods
  const [includeTax, setIncludeTax] = useState<boolean>(true); // Whether to add 8% tax to JPY prices
  
  // Form for manual additions
  const [newItemName, setNewItemName] = useState<string>("");
  const [newItemJpy, setNewItemJpy] = useState<number>(0);
  const [newItemEnglish, setNewItemEnglish] = useState<string>("");
  const [newItemRomaji, setNewItemRomaji] = useState<string>("");
  const [newItemCategory, setNewItemCategory] = useState<CategoryType>("Protein");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // Edit item state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editEnglish, setEditEnglish] = useState<string>("");
  const [editRomaji, setEditRomaji] = useState<string>("");
  const [editJpy, setEditJpy] = useState<number>(0);
  const [editCategory, setEditCategory] = useState<CategoryType>("Protein");

  // Fetch Live Exchange Rate on component mount
  useEffect(() => {
    const fetchLiveRate = async () => {
      try {
        const response = await fetch("/api/exchange-rate");
        if (response.ok) {
          const data = await response.json();
          if (data.rate) {
            setExchangeRate(data.rate);
            setIsLiveRate(!data.fallback);
          }
        }
      } catch (err) {
        console.error("Failed to load exchange rate from API, using fallback:", err);
      }
    };
    fetchLiveRate();
  }, []);

  // Handler to load a sample receipt
  const loadSample = (sample: SampleReceipt) => {
    setReceiptText(sample.text);
    // Clear image when loading sample text
    setReceiptImage(null);
    setImageMimeType(null);
    setImagePreviewUrl(null);
    setError(null);
  };

  // Process uploaded image file
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, JPEG, WEBP).");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(",")[1];
      setReceiptImage(base64String);
      setImageMimeType(file.type);
      setImagePreviewUrl(reader.result as string);
      
      // Auto-trigger OCR and parser flow on upload
      processImageFlow(base64String, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  const removeImage = () => {
    setReceiptImage(null);
    setImageMimeType(null);
    setImagePreviewUrl(null);
  };

  // Helper to calculate total price of an item including optional tax and conversion to IDR
  const calculateItemPriceIdr = (priceJpy: number) => {
    const taxMultiplier = includeTax ? (1 + taxRate / 100) : 1;
    const priceWithTax = priceJpy * taxMultiplier;
    return Math.round(priceWithTax * exchangeRate);
  };

  // Helper to calculate original item JPY with tax
  const calculateItemPriceJpyWithTax = (priceJpy: number) => {
    const taxMultiplier = includeTax ? (1 + taxRate / 100) : 1;
    return Math.round(priceJpy * taxMultiplier);
  };

  // Process the receipt text by calling the server-side API (the same existing robust parser)
  const handleProcessReceipt = async (textToParse?: string) => {
    const text = textToParse !== undefined ? textToParse : receiptText;
    const hasText = text.trim().length > 0;

    if (!hasText) {
      setError("Please paste a receipt text, upload a receipt image, or choose a demo receipt below.");
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStatus("Translating, categorizing and converting items...");
    try {
      const response = await fetch("/api/parse-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receiptText: text,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to process the receipt.");
      }

      // Generate local client-side IDs for safety
      const itemsWithIds = (data.items || []).map((item: any, idx: number) => ({
        ...item,
        id: `parsed-${idx}-${Date.now()}`
      }));

      setParsedData(data);
      setCustomItems(itemsWithIds);
      setStoreName(data.Store || data.storeName || "Unknown Store");
      setReceiptDate(data.date || new Date().toISOString().split("T")[0]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while parsing. Please check your network and try again.");
    } finally {
      setLoading(false);
      setLoadingStatus("");
    }
  };

  // High-reliability dual-stage flow: extract raw text, then parse it
  const processImageFlow = async (base64: string, mime: string) => {
    setLoading(true);
    setError(null);
    setLoadingStatus("Reading Japanese text from receipt photo using Gemini...");
    try {
      // Step 1: Extract Text (OCR)
      const extractResponse = await fetch("/api/extract-text", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receiptImage: base64,
          mimeType: mime
        })
      });

      const extractData = await extractResponse.json();
      if (!extractResponse.ok) {
        throw new Error(extractData.error || "Failed to extract text from the receipt image.");
      }

      const extractedText = extractData.text;
      setReceiptText(extractedText);
      setShowExtractedText(true);

      // Step 2: Feed the extracted text to the existing parser
      setLoadingStatus("Translating, categorizing and converting items...");
      const parseResponse = await fetch("/api/parse-receipt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receiptText: extractedText
        })
      });

      const parseData = await parseResponse.json();
      if (!parseResponse.ok) {
        throw new Error(parseData.error || "Failed to parse extracted receipt text.");
      }

      const itemsWithIds = (parseData.items || []).map((item: any, idx: number) => ({
        ...item,
        id: `parsed-${idx}-${Date.now()}`
      }));

      setParsedData(parseData);
      setCustomItems(itemsWithIds);
      setStoreName(parseData.Store || parseData.storeName || "Unknown Store");
      setReceiptDate(parseData.date || new Date().toISOString().split("T")[0]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "OCR image processing failed. Try pasting receipt text manually or upload a clearer photo.");
      setActiveTab('paste'); // Switch to manual text paste tab so they have access to the fallback option
    } finally {
      setLoading(false);
      setLoadingStatus("");
    }
  };

  // Quick reset back to start state
  const handleReset = () => {
    setParsedData(null);
    setCustomItems([]);
    setStoreName("");
    setReceiptDate("");
    setReceiptText("");
    setReceiptImage(null);
    setImageMimeType(null);
    setImagePreviewUrl(null);
    setError(null);
    setLoadingStatus("");
    setShowExtractedText(false);
    setActiveTab('upload');
  };

  // Category Colors Map
  const getCategoryColor = (cat: CategoryType) => {
    switch (cat) {
      case "Protein":
        return { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-100", label: "Protein 🥩" };
      case "Vegetables":
        return { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100", label: "Vegetables 🥬" };
      case "Fruits":
        return { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100", label: "Fruits 🍎" };
      case "Dairy":
        return { bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-100", label: "Dairy 🥛" };
      case "Beverages":
        return { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-100", label: "Beverages 🍹" };
      case "Dessert":
        return { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-100", label: "Dessert 🍰" };
      case "Carbohydrates":
        return { bg: "bg-yellow-50", text: "text-yellow-800", border: "border-yellow-200", label: "Carbs 🍞" };
      case "Personal Care":
        return { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-100", label: "Personal Care 🧴" };
      case "Home Care":
        return { bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-200", label: "Home Care 🧼" };
      default:
        return { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200", label: cat };
    }
  };

  // Calculation memo values
  const calculations = useMemo(() => {
    let totalJpyRaw = 0;
    let totalJpyWithTax = 0;
    let totalIdr = 0;
    
    customItems.forEach(item => {
      totalJpyRaw += item.priceJpy;
      totalJpyWithTax += calculateItemPriceJpyWithTax(item.priceJpy);
      totalIdr += calculateItemPriceIdr(item.priceJpy);
    });

    // Group items by category to build nice visual metrics
    const categoryTotals: Record<CategoryType, { count: number; jpy: number; idr: number }> = {} as any;
    
    CATEGORIES.forEach(cat => {
      categoryTotals[cat] = { count: 0, jpy: 0, idr: 0 };
    });

    customItems.forEach(item => {
      if (categoryTotals[item.category]) {
        categoryTotals[item.category].count += 1;
        categoryTotals[item.category].jpy += item.priceJpy;
        categoryTotals[item.category].idr += calculateItemPriceIdr(item.priceJpy);
      }
    });

    return {
      totalJpyRaw,
      totalJpyWithTax,
      totalIdr,
      categoryTotals,
    };
  }, [customItems, exchangeRate, taxRate, includeTax]);

  // Handle manual item delete
  const handleDeleteItem = (id: string) => {
    setCustomItems(prev => prev.filter(item => item.id !== id));
  };

  // Handle trigger manual edits
  const startEditItem = (item: ReceiptItem) => {
    setEditingId(item.id);
    setEditEnglish(item.englishName);
    setEditRomaji(item.romaji);
    setEditJpy(item.priceJpy);
    setEditCategory(item.category);
  };

  // Save manual edit
  const saveEditItem = (id: string) => {
    setCustomItems(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          englishName: editEnglish,
          romaji: editRomaji,
          priceJpy: editJpy,
          category: editCategory
        };
      }
      return item;
    }));
    setEditingId(null);
  };

  // Add custom manual item
  const handleAddManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemEnglish.trim()) return;

    const newItem: ReceiptItem = {
      id: `manual-${Date.now()}`,
      japaneseName: newItemName.trim() || "Manual Addition",
      priceJpy: newItemJpy,
      englishName: newItemEnglish.trim(),
      romaji: newItemRomaji.trim() || newItemEnglish.trim().toLowerCase(),
      category: newItemCategory
    };

    setCustomItems(prev => [...prev, newItem]);
    
    // Reset Form
    setNewItemName("");
    setNewItemJpy(0);
    setNewItemEnglish("");
    setNewItemRomaji("");
    setNewItemCategory("Protein");
    setShowAddForm(false);
  };

  return (
    <div className="min-h-screen bg-[#fffcfd] text-slate-800 font-sans selection:bg-pink-100 selection:text-pink-900">
      {/* Navbar Banner / Header */}
      <header className="bg-white border-b border-pink-100 sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-pink-600 flex items-center justify-center shadow-md shadow-pink-100">
                <Receipt className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-black font-display tracking-tight text-pink-700">JPY2IDR</span>
                <span className="ml-2 text-[10px] font-bold bg-pink-50 text-pink-700 px-2 py-0.5 rounded-full border border-pink-100 inline-block align-middle">
                  Japan 🇯🇵 ➔ 🇮🇩 IDR Receipt Assistant
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 text-xs font-medium text-slate-500">
              <div className="flex items-center space-x-1.5 bg-pink-50/50 px-3 py-1.5 rounded-lg border border-pink-100/50">
                <Coins className="w-3.5 h-3.5 text-pink-600" />
                <span className="text-[11px]">
                  Rate: <strong className="text-pink-700">1 JPY = {exchangeRate} IDR</strong>
                  {isLiveRate ? (
                    <span className="ml-1.5 px-1 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] rounded-sm font-semibold">Wise Live</span>
                  ) : (
                    <span className="ml-1.5 px-1 py-0.5 bg-amber-100 text-amber-800 text-[9px] rounded-sm font-semibold">Fixed fallback</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Welcome Info Banner */}
      <div className="bg-gradient-to-r from-pink-700 via-pink-600 to-rose-700 text-white py-12 px-4 shadow-inner relative overflow-hidden">
        {/* Subtle geometric background shapes */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500 opacity-20 rounded-full blur-2xl transform translate-x-12 -translate-y-12"></div>
        <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-rose-500 opacity-15 rounded-full blur-3xl"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <span className="bg-white/10 text-white border border-white/20 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            Budget Smart, Cook Deliberately
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight mt-3">
            Translate & Convert Japanese Receipts Instantly!
          </h1>
          <p className="mt-3 text-pink-100 max-w-2xl mx-auto text-sm leading-relaxed">
            Scan with your camera, upload a photo, or paste Japanese receipt items. JPY2IDR immediately translates to English, outputs Romaji pronunciations, classifies into food groups, and converts to Rupiah with Wise Live Rates.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 justify-center text-xs">
            <span className="bg-white/15 backdrop-blur-xs text-white border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-1.5 font-medium">
              ✨ Intelligent English + Hepburn Romaji
            </span>
            <span className="bg-white/15 backdrop-blur-xs text-white border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-1.5 font-medium">
              🥗 Automatic Food & Care Categorization
            </span>
            <span className="bg-white/15 backdrop-blur-xs text-white border border-white/10 px-3 py-1.5 rounded-full flex items-center gap-1.5 font-medium">
              💹 Accurate Live Currency Conversion
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {!parsedData ? (
          /* ================= SCREEN 1: INPUT AND PARSING ================= */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Input & Paste Area (Left Column) */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-pink-100 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-pink-50 flex items-center justify-center">
                    <Receipt className="w-4 h-4 text-pink-700" />
                  </div>
                  <h2 className="text-base font-bold font-display text-slate-800">
                    Input Method
                  </h2>
                </div>
                <span className="text-xs text-pink-500 font-semibold bg-pink-50 px-2.5 py-0.5 rounded-full">Japanese Store Receipt</span>
              </div>

              {/* Tab Selector */}
              <div className="flex border-b border-pink-100 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('upload');
                    setError(null);
                  }}
                  className={`flex-1 pb-3 text-xs sm:text-sm font-bold text-center border-b-2 transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'upload'
                      ? "border-pink-600 text-pink-700 font-black"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>📸 Upload Receipt Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('paste');
                    setError(null);
                  }}
                  className={`flex-1 pb-3 text-xs sm:text-sm font-bold text-center border-b-2 transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'paste'
                      ? "border-pink-600 text-pink-700 font-black"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>✍️ Paste Receipt Text</span>
                </button>
              </div>

              {/* Grid of inputs */}
              <div className="space-y-6 flex-grow">
                
                {activeTab === 'upload' ? (
                  /* IMAGE UPLOAD TAB */
                  <div className="space-y-4">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Drag & Drop / Upload Receipt Photo (Primary Flow)
                    </label>
                    
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-xl p-6 text-center transition-all ${
                        isDragging 
                          ? "border-pink-500 bg-pink-50/40" 
                          : imagePreviewUrl 
                            ? "border-pink-300 bg-[#fffcfd]" 
                            : "border-slate-200 hover:border-pink-400 bg-slate-50/50"
                      }`}
                    >
                      {imagePreviewUrl ? (
                        <div className="relative inline-block max-w-[200px] mx-auto">
                          <img 
                            src={imagePreviewUrl} 
                            alt="Receipt Preview" 
                            className="rounded-lg shadow-md max-h-[160px] object-cover border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={removeImage}
                            className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full p-1 shadow-md hover:bg-rose-700 transition-colors"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <p className="text-[10px] text-slate-400 font-mono mt-2 truncate">Image loaded successfully</p>
                        </div>
                      ) : (
                        <div className="space-y-2 py-4">
                          <div className="flex justify-center">
                            <Upload className="w-8 h-8 text-pink-400" />
                          </div>
                          <div className="text-xs text-slate-600">
                            <label className="relative cursor-pointer bg-white rounded-md font-bold text-pink-600 hover:text-pink-500 focus-within:outline-none">
                              <span>Upload receipt picture</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    handleImageFile(e.target.files[0]);
                                  }
                                }}
                              />
                            </label>
                            <span className="text-slate-400"> or drag & drop here</span>
                          </div>
                          <p className="text-[10px] text-slate-400">Supports PNG, JPG, JPEG, WEBP files</p>
                        </div>
                      )}
                    </div>

                    {/* Extracted Text Section (Collapsible & Editable) */}
                    {receiptText && (
                      <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                            📝 Extracted OCR Text (Editable)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowExtractedText(!showExtractedText)}
                            className="text-[10px] font-bold text-pink-600 hover:underline"
                          >
                            {showExtractedText ? "Hide Text" : "Show Text"}
                          </button>
                        </div>

                        {showExtractedText && (
                          <div className="space-y-3">
                            <textarea
                              value={receiptText}
                              onChange={(e) => setReceiptText(e.target.value)}
                              placeholder="Raw extracted text appears here..."
                              className="w-full p-3 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500/10 focus:border-pink-500 transition-colors resize-y min-h-[120px]"
                            />
                            <p className="text-[10px] text-slate-400 leading-normal">
                              Tip: You can edit the extracted text above to fix any Japanese character scanning errors, then click the reprocess button below.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* MANUAL TEXT PASTE TAB */
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Paste Copied Receipt Text (Manual Fallback)
                      </label>
                      {receiptText && (
                        <button
                          onClick={() => setReceiptText("")}
                          className="text-[10px] font-bold text-rose-500 hover:underline flex items-center gap-1"
                        >
                          <RotateCcw className="w-2.5 h-2.5" /> Clear Text
                        </button>
                      )}
                    </div>
                    <textarea
                      id="receipt-text-input"
                      value={receiptText}
                      onChange={(e) => {
                        setReceiptText(e.target.value);
                        if (receiptImage) removeImage(); // prioritize text if typed
                      }}
                      placeholder={`Example receipt text format:\nMaxValu Supermarket\n鶏もも肉 ¥450\nキャベツ ¥158\n明治牛乳 ¥238\n...\n`}
                      className="w-full p-4 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500/10 focus:border-pink-500 transition-colors placeholder:text-slate-400 resize-y min-h-[180px]"
                    />
                  </div>
                )}

              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-4">
                {/* Custom Quick Settings inside Parsing Panel */}
                <div className="bg-pink-50/30 p-4 rounded-xl border border-pink-100/50 flex flex-wrap gap-4 items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-600">JPY to IDR Conversion:</span>
                    <div className="flex items-center bg-white border border-pink-200 rounded-lg px-2 py-1 shadow-2xs">
                      <span className="text-xs text-slate-400 mr-1">Rp</span>
                      <input
                        type="number"
                        value={exchangeRate}
                        onChange={(e) => setExchangeRate(Number(e.target.value) || 1)}
                        className="w-16 text-xs font-bold text-pink-700 bg-transparent border-none focus:outline-none text-center"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">/ JPY</span>
                  </div>

                  <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeTax}
                        onChange={(e) => setIncludeTax(e.target.checked)}
                        className="rounded-sm border-pink-300 text-pink-600 focus:ring-pink-500"
                      />
                      <span className="text-xs font-medium text-slate-600">Include {taxRate}% Tax</span>
                    </label>
                  </div>
                </div>

                {error && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-800 px-4 py-3 rounded-xl flex items-start space-x-2 text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold">Oops! </strong> {error}
                      <p className="mt-1 text-rose-700/80">Tip: Upload a clean photo containing grocery items or paste standard receipt items & prices.</p>
                    </div>
                  </div>
                )}

                {loading ? (
                  <div className="w-full bg-slate-50 border border-slate-200 p-4 rounded-xl text-center space-y-3">
                    <div className="flex justify-center">
                      <svg className="animate-spin h-6 w-6 text-pink-600" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    </div>
                    <div className="text-xs font-bold text-pink-800 animate-pulse">{loadingStatus || "Processing receipt..."}</div>
                    <p className="text-[10px] text-slate-400 max-w-sm mx-auto">Gemini is translating Japanese characters, mapping items to categories, and applying current exchange rates.</p>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      if (activeTab === 'upload' && receiptImage) {
                        processImageFlow(receiptImage, imageMimeType!);
                      } else {
                        handleProcessReceipt();
                      }
                    }}
                    disabled={loading || (activeTab === 'upload' && !receiptImage) || (activeTab === 'paste' && !receiptText.trim())}
                    className={`w-full py-4 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md flex items-center justify-center space-x-2 transition-all transform hover:-translate-y-0.5 active:translate-y-0 ${
                      (activeTab === 'upload' && !receiptImage) || (activeTab === 'paste' && !receiptText.trim())
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed shadow-none"
                        : "bg-pink-600 hover:bg-pink-700 text-white shadow-pink-100"
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {activeTab === 'upload' 
                        ? (receiptText ? "Reprocess Extracted Text" : "Process Photo Receipt")
                        : "Process Paste/Manual Text"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

            </div>

            {/* Side Help & Sample Receipts Column */}
            <div className="lg:col-span-5 flex flex-col space-y-6">
              
              {/* Demo Mode / Samples Selector */}
              <div className="bg-white p-6 rounded-2xl border border-pink-50 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-3.5 flex items-center space-x-2">
                  <span className="w-1.5 h-3 bg-pink-600 rounded-xs"></span>
                  <span>Select a Demo Receipt Text</span>
                </h3>
                <p className="text-xs text-slate-500 mb-4 leading-normal">
                  Don't have an receipt handy? Click one of the options below to instantly import authentic test receipts from Japanese supermarkets & convenience stores:
                </p>

                <div className="space-y-3">
                  {SAMPLE_RECEIPTS.map((sample) => (
                    <button
                      key={sample.id}
                      onClick={() => loadSample(sample)}
                      className="w-full text-left p-3.5 rounded-xl border border-slate-100 hover:border-pink-300 hover:bg-pink-50/10 transition-all group flex flex-col"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-slate-800 group-hover:text-pink-700">
                          {sample.title}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono bg-slate-50 px-2 py-0.5 rounded group-hover:bg-pink-50 group-hover:text-pink-700">
                          {sample.id === "seven_eleven" ? "Convenience" : "Supermarket"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                        {sample.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Informative Help Guide for Indonesian users in Japan */}
              <div className="bg-pink-50/20 p-6 rounded-2xl border border-pink-100/40 flex flex-col space-y-4">
                <div className="flex items-center space-x-2">
                  <HelpCircle className="w-4.5 h-4.5 text-pink-700 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-pink-900">
                    Why Use JPY2IDR?
                  </h3>
                </div>

                <ul className="space-y-2.5 text-xs text-pink-900/90 leading-relaxed">
                  <li className="flex items-start">
                    <span className="text-pink-500 mr-1.5 font-bold">•</span>
                    <span><strong>Expat Budgeting:</strong> Yen price tags feel small (e.g., ¥200), but converting to Rupiah prevents spending leaks on snacks and beverages.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-pink-500 mr-1.5 font-bold">•</span>
                    <span><strong>Hepburn Romaji & Translations:</strong> Automatically translates Japanese food labels into plain English and generates phonetic Hepburn Romaji.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-pink-500 mr-1.5 font-bold">•</span>
                    <span><strong>Nutritional Categories:</strong> Checks if your budget is spent on clean proteins and vegetables versus snack items.</span>
                  </li>
                </ul>

                <div className="pt-2 border-t border-pink-200/40 flex justify-between items-center text-[10px] text-pink-600 font-semibold">
                  <span>💰 Powered by Wise Currency Rates</span>
                  <span>JPY2IDR v1.2</span>
                </div>
              </div>

            </div>

          </div>
        ) : (
          /* ================= SCREEN 2: RESULTS AND EDITING ================= */
          <div className="space-y-8 animate-fadeIn">
            
            {/* Header Controls (Allows back to scan / changing currency rate live) */}
            <div className="bg-white p-4 rounded-xl border border-pink-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                onClick={handleReset}
                className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-pink-700 py-2.5 px-4 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-pink-500" />
                <span>Reset / Scan Another Receipt</span>
              </button>

              {/* Dynamic conversion controls while in active view */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-500">Exchange Rate:</span>
                  <div className="flex items-center bg-[#fffcfd] border border-pink-200 rounded-lg px-2.5 py-1">
                    <span className="text-pink-500 font-bold mr-1">Rp</span>
                    <input
                      type="number"
                      value={exchangeRate}
                      onChange={(e) => setExchangeRate(Number(e.target.value) || 1)}
                      className="w-16 font-bold text-pink-700 bg-transparent border-none focus:outline-none text-center"
                    />
                    <span className="text-slate-400 ml-1">/ JPY</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTax}
                      onChange={(e) => setIncludeTax(e.target.checked)}
                      className="rounded-sm border-pink-300 text-pink-600 focus:ring-pink-500"
                    />
                    <span className="text-xs text-slate-600">Add {taxRate}% Consumption Tax</span>
                  </label>
                </div>
                
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="bg-pink-50 text-pink-700 hover:bg-pink-100 px-3 py-1.5 rounded-lg border border-pink-100 flex items-center space-x-1.5 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Manual Item</span>
                </button>
              </div>
            </div>

            {/* RAW EXTRACTED TEXT EDITOR FALLBACK ON SCREEN 2 */}
            {receiptText && (
              <div className="bg-white p-5 rounded-2xl border border-pink-100 shadow-sm max-w-4xl mx-auto w-full">
                <details className="group">
                  <summary className="flex items-center justify-between cursor-pointer list-none select-none">
                    <div className="flex items-center space-x-2">
                      <span className="p-1 rounded bg-pink-50 text-pink-600 group-open:bg-pink-100 group-open:text-pink-700 transition-colors">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-bold text-slate-700">📝 Raw Extracted Text (Click to View / Edit & Reparse)</span>
                    </div>
                    <span className="text-pink-500 font-bold text-xs transition-transform group-open:rotate-180">▼</span>
                  </summary>
                  
                  <div className="mt-4 pt-4 border-t border-pink-50 space-y-3">
                    <textarea
                      value={receiptText}
                      onChange={(e) => setReceiptText(e.target.value)}
                      className="w-full p-4 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500/10 focus:border-pink-500 transition-colors resize-y min-h-[140px]"
                      placeholder="Extracted receipt text..."
                    />
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <p className="text-[10px] text-slate-400 max-w-md leading-normal">
                        Spotted a parsing or OCR issue? You can correct the Japanese text directly in the box above and click "Reparse & Update Report".
                      </p>
                      <button
                        type="button"
                        onClick={() => handleProcessReceipt(receiptText)}
                        disabled={loading || !receiptText.trim()}
                        className="bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs py-2 px-4 rounded-xl transition-colors shadow-xs flex items-center gap-1"
                      >
                        {loading ? "Reparsing..." : "⚡ Reparse & Update Report"}
                      </button>
                    </div>
                  </div>
                </details>
              </div>
            )}

            {/* Manual item addition form popup/collapse */}
            {showAddForm && (
              <form onSubmit={handleAddManualItem} className="bg-pink-50/20 p-5 rounded-2xl border border-pink-100 animate-slideDown max-w-2xl mx-auto">
                <h4 className="text-xs font-bold uppercase text-pink-800 tracking-widest mb-3.5">
                  Add New Custom Grocery Item
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Item Name (English) *</label>
                    <input
                      type="text"
                      required
                      value={newItemEnglish}
                      onChange={(e) => setNewItemEnglish(e.target.value)}
                      placeholder="e.g. Fresh Milk"
                      className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-pink-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Category *</label>
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value as CategoryType)}
                      className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-pink-500"
                    >
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Price in JPY (Yen) *</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={newItemJpy || ""}
                      onChange={(e) => setNewItemJpy(Number(e.target.value) || 0)}
                      placeholder="e.g. 238"
                      className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-pink-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Romaji / Japanese Name (Optional)</label>
                    <input
                      type="text"
                      value={newItemRomaji}
                      onChange={(e) => setNewItemRomaji(e.target.value)}
                      placeholder="e.g. Meiji Oishii Gyuunyuu"
                      className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-slate-500 hover:bg-slate-100 px-3.5 py-2 rounded-lg font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="text-xs bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg font-bold shadow-xs"
                  >
                    Add Item
                  </button>
                </div>
              </form>
            )}

            {/* Results Grid (Left: Receipt Paper, Right: Stats and Categories) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Receipt Visualizer (Left Column - Spans 8 cols on large screens) */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Modern Receipt View Table container */}
                <div className="bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden">
                  
                  {/* Shop Information & Summary Header */}
                  <div className="p-6 bg-pink-50/10 border-b border-pink-100/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-lg bg-pink-50 flex items-center justify-center text-pink-700">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900 leading-tight flex flex-wrap items-center gap-2">
                          <span>{getDisplayStoreName(storeName)}</span>
                          {parsedData?.parsedOffline && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold bg-pink-100 text-pink-800 border border-pink-200" title="Parsed instantly with local dictionary fallback">
                              ⚡ Local Fallback Enabled
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center space-x-2 mt-0.5">
                          <span>📅 Date: {receiptDate}</span>
                          <span className="text-slate-300">•</span>
                          <span>🛒 {customItems.length} items</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Total Budget Cost</p>
                      <p className="text-2xl font-black text-pink-700 font-display">
                        Rp {calculations.totalIdr.toLocaleString("id-ID")}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Equivalent to ¥{calculations.totalJpyWithTax} JPY {includeTax ? `(incl. ${taxRate}% tax)` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Desktop Itemized Table / Mobile List */}
                  <div className="overflow-x-auto">
                    
                    {customItems.length === 0 ? (
                      <div className="p-8 text-center text-slate-400">
                        <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm">No items in active receipt. Add an item or scan a new receipt.</p>
                      </div>
                    ) : (
                      <>
                        {/* Desktop version (visible on sm and larger) */}
                        <table className="w-full text-left border-collapse hidden sm:table">
                          <thead>
                            <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                              <th className="py-3.5 px-6">Grocery Item (English / Romaji)</th>
                              <th className="py-3.5 px-4">Category</th>
                              <th className="py-3.5 px-4 text-right">Price (IDR)</th>
                              <th className="py-3.5 px-6 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {customItems.map((item) => {
                              const isEditing = editingId === item.id;
                              const catMeta = getCategoryColor(item.category);
                              
                              return (
                                <tr key={item.id} className="hover:bg-pink-50/5 transition-colors">
                                  {/* Item Details */}
                                  <td className="py-4 px-6">
                                    {isEditing ? (
                                      <div className="space-y-1.5 max-w-xs">
                                        <input
                                          type="text"
                                          value={editEnglish}
                                          onChange={(e) => setEditEnglish(e.target.value)}
                                          className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded focus:outline-none focus:border-pink-500"
                                          placeholder="English Name"
                                        />
                                        <input
                                          type="text"
                                          value={editRomaji}
                                          onChange={(e) => setEditRomaji(e.target.value)}
                                          className="w-full text-[10px] p-1.5 bg-white border border-slate-200 rounded font-mono focus:outline-none focus:border-pink-500"
                                          placeholder="Romaji/Japanese"
                                        />
                                        <div className="flex items-center space-x-1.5 bg-pink-50/40 p-1.5 rounded border border-pink-100 text-[10px] text-pink-950 mt-1">
                                          <span className="font-bold text-pink-700">Yen (¥):</span>
                                          <input
                                            type="number"
                                            value={editJpy || ""}
                                            onChange={(e) => setEditJpy(Number(e.target.value) || 0)}
                                            className="w-16 text-[10px] px-1 bg-white border border-pink-200 rounded text-center focus:outline-none focus:border-pink-500"
                                          />
                                        </div>
                                      </div>
                                    ) : (
                                      <div>
                                        <p className="font-semibold text-slate-800 leading-tight">
                                          {item.englishName}
                                        </p>
                                        <p className="text-[11px] text-slate-400 font-medium italic mt-0.5">
                                          {item.romaji} <span className="text-slate-300 font-normal">({item.japaneseName})</span>
                                        </p>
                                      </div>
                                    )}
                                  </td>

                                  {/* Category Tag */}
                                  <td className="py-4 px-4">
                                    {isEditing ? (
                                      <select
                                        value={editCategory}
                                        onChange={(e) => setEditCategory(e.target.value as CategoryType)}
                                        className="text-xs p-1 bg-white border border-slate-200 rounded focus:outline-none focus:border-pink-500"
                                      >
                                        {CATEGORIES.map(cat => (
                                          <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold border ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}>
                                        {catMeta.label}
                                      </span>
                                    )}
                                  </td>



                                  {/* Price IDR */}
                                  <td className="py-4 px-4 text-right font-bold text-slate-900">
                                    {isEditing ? (
                                      <span className="text-xs text-slate-400 italic">Auto-calc</span>
                                    ) : (
                                      <span>
                                        Rp {calculateItemPriceIdr(item.priceJpy).toLocaleString("id-ID")}
                                      </span>
                                    )}
                                  </td>

                                  {/* Actions */}
                                  <td className="py-4 px-6 text-right">
                                    <div className="flex items-center justify-end space-x-2">
                                      {isEditing ? (
                                        <button
                                          onClick={() => saveEditItem(item.id)}
                                          className="text-white bg-pink-600 hover:bg-pink-700 p-1 rounded-md transition-colors"
                                          title="Save"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => startEditItem(item)}
                                          className="text-slate-400 hover:text-pink-700 p-1 hover:bg-slate-100 rounded-md transition-colors"
                                          title="Edit item"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleDeleteItem(item.id)}
                                        className="text-slate-400 hover:text-rose-600 p-1 hover:bg-slate-100 rounded-md transition-colors"
                                        title="Delete item"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Mobile view (cards instead of tables, visible under sm) */}
                        <div className="sm:hidden divide-y divide-slate-100">
                          {customItems.map((item) => {
                            const isEditing = editingId === item.id;
                            const catMeta = getCategoryColor(item.category);
                            
                            return (
                              <div key={item.id} className="p-4 space-y-3">
                                <div className="flex justify-between items-start">
                                  {isEditing ? (
                                    <div className="space-y-1.5 w-full">
                                      <input
                                        type="text"
                                        value={editEnglish}
                                        onChange={(e) => setEditEnglish(e.target.value)}
                                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded focus:outline-none focus:border-pink-500"
                                        placeholder="English Name"
                                      />
                                      <input
                                        type="text"
                                        value={editRomaji}
                                        onChange={(e) => setEditRomaji(e.target.value)}
                                        className="w-full text-[10px] p-1.5 bg-white border border-slate-200 rounded font-mono focus:outline-none focus:border-pink-500"
                                        placeholder="Romaji"
                                      />
                                      <div className="flex items-center space-x-1.5 bg-pink-50/40 p-1.5 rounded border border-pink-100 text-[10px] text-pink-950 mt-1">
                                        <span className="font-bold text-pink-700">Yen (¥):</span>
                                        <input
                                          type="number"
                                          value={editJpy || ""}
                                          onChange={(e) => setEditJpy(Number(e.target.value) || 0)}
                                          className="w-16 text-[10px] px-1 bg-white border border-pink-200 rounded text-center focus:outline-none focus:border-pink-500"
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <div>
                                      <h4 className="font-bold text-slate-800 leading-tight">{item.englishName}</h4>
                                      <p className="text-xs text-slate-400 italic mt-0.5">{item.romaji} ({item.japaneseName})</p>
                                    </div>
                                  )}

                                  <div className="flex items-center space-x-1 shrink-0 ml-2">
                                    {isEditing ? (
                                      <button
                                        onClick={() => saveEditItem(item.id)}
                                        className="text-white bg-pink-600 p-1.5 rounded-md"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => startEditItem(item)}
                                        className="text-slate-400 p-1.5 hover:bg-slate-100 rounded-md"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleDeleteItem(item.id)}
                                      className="text-slate-400 hover:text-rose-600 p-1.5 hover:bg-slate-100 rounded-md"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between text-xs pt-1">
                                  {isEditing ? (
                                    <select
                                      value={editCategory}
                                      onChange={(e) => setEditCategory(e.target.value as CategoryType)}
                                      className="text-xs p-1 bg-white border border-slate-200 rounded"
                                    >
                                      {CATEGORIES.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}>
                                      {catMeta.label}
                                    </span>
                                  )}

                                  <div className="text-right">
                                    <span className="font-extrabold text-pink-700 text-sm block">
                                      Rp {calculateItemPriceIdr(item.priceJpy).toLocaleString("id-ID")}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}

                  </div>

                  {/* Explicit Totals Summary Bar for easy scanning and testing */}
                  <div className="bg-pink-50/20 py-4 px-6 border-t border-slate-100/80 flex flex-col sm:flex-row justify-between items-center text-xs font-bold text-slate-700 gap-3">
                    <div className="flex items-center space-x-1.5" id="summary-items-count">
                      <span>Total Items:</span>
                      <span className="bg-pink-100 text-pink-800 px-3 py-0.5 rounded-full font-extrabold text-[11px]">{customItems.length}</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-sm text-pink-700" id="summary-total-cost">
                      <span>Total Cost (IDR):</span>
                      <span className="text-base font-black">Rp {calculations.totalIdr.toLocaleString("id-ID")}</span>
                    </div>
                  </div>

                  {/* Receipt Paper Bottom Zig-Zag Polish (Looks like real receipt tear) */}
                  <div className="bg-slate-50 py-4 px-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-slate-400 leading-normal text-center sm:text-left">
                      * Conversions align with actual Wise rates. 1 JPY = Rp {exchangeRate} {includeTax ? `plus ${taxRate}% local tax.` : ""}
                    </p>
                    
                    <button
                      onClick={() => {
                        // Generate markdown report for simple, clean consumption
                        const itemsTxt = customItems.map(item => `| ${item.englishName} | *${item.romaji}* | ${item.category} | Rp ${calculateItemPriceIdr(item.priceJpy).toLocaleString("id-ID")} (¥${item.priceJpy}) |`).join("\n");
                        const report = `### JPY2IDR Expense Report 🧾\n\n**Store:** ${storeName}\n**Date:** ${receiptDate}\n\n| Item | Romaji | Category | Price (IDR) |\n| :--- | :--- | :--- | :--- |\n${itemsTxt}\n\n**Total Items:** ${customItems.length}\n**Total Cost:** **Rp ${calculations.totalIdr.toLocaleString("id-ID")}** (¥${calculations.totalJpyWithTax} JPY)\n\n*Translated & converted dynamically using JPY2IDR.*`;
                        
                        navigator.clipboard.writeText(report);
                        alert("Markdown Expense Report copied to clipboard successfully! Perfect for budgeting documents or messages.");
                      }}
                      className="text-xs bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-2.5 rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Copy Markdown Report</span>
                    </button>
                  </div>

                </div>

              </div>

              {/* Sidebar Category Stats & Indonesian Expats Guidance (Right Column - 4 cols) */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* Visual breakdown progress box */}
                <div className="bg-white p-6 rounded-2xl border border-pink-50 shadow-xs">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-pink-600" />
                    <span>Cost Distribution</span>
                  </h3>

                  <div className="space-y-4">
                    {CATEGORIES.map(cat => {
                      const data = calculations.categoryTotals[cat];
                      if (!data || data.count === 0) return null;
                      
                      const percentage = calculations.totalIdr > 0 ? (data.idr / calculations.totalIdr) * 100 : 0;
                      const catColors = getCategoryColor(cat);

                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 flex items-center space-x-1">
                              <span>{catColors.label}</span>
                              <span className="text-[10px] text-slate-400 font-normal">({data.count}x)</span>
                            </span>
                            <span className="font-bold text-slate-900">
                              Rp {data.idr.toLocaleString("id-ID")} ({Math.round(percentage)}%)
                            </span>
                          </div>
                          
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                cat === "Protein" ? "bg-rose-400" :
                                cat === "Vegetables" ? "bg-emerald-400" :
                                cat === "Fruits" ? "bg-amber-400" :
                                cat === "Dairy" ? "bg-sky-400" :
                                cat === "Beverages" ? "bg-teal-400" :
                                cat === "Dessert" ? "bg-pink-400" :
                                cat === "Carbohydrates" ? "bg-yellow-400" :
                                cat === "Personal Care" ? "bg-purple-400" :
                                "bg-slate-400"
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}

                    {customItems.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">No data to display. Please scan a receipt to unlock metrics.</p>
                    )}
                  </div>
                </div>

                {/* Indonesian Living in Japan Custom Expat Advice & Tips */}
                <div className="bg-gradient-to-br from-[#fff7f9] to-[#fff3f6] text-pink-950 p-6 rounded-2xl border border-pink-100 shadow-xs space-y-4 relative overflow-hidden">
                  <div className="absolute bottom-0 right-0 w-32 h-32 bg-pink-100/40 rounded-full blur-xl"></div>
                  
                  <div className="flex items-center space-x-2 relative z-10">
                    <Globe className="w-4.5 h-4.5 text-pink-700" />
                    <h3 className="text-xs font-black uppercase tracking-widest text-pink-800">
                      Japan Shopping Guide 🇯🇵
                    </h3>
                  </div>

                  <div className="space-y-3 text-xs relative z-10 leading-relaxed text-slate-700">
                    
                    {/* Halal meat and ingredients reminder if customItems contains Protein */}
                    {calculations.categoryTotals["Protein"].count > 0 && (
                      <div className="p-3.5 rounded-xl bg-white border border-pink-100 shadow-2xs">
                        <p className="font-bold text-pink-800 mb-0.5">🥩 Halal & Ingredients Check:</p>
                        <p className="text-[11px] leading-normal text-slate-600">
                          Prepackaged meat/bento at Lawson or supermarkets frequently use cooking wine or pork extracts. Always inspect the labels for <strong className="text-pink-700">豚肉 (Pork)</strong>, <strong className="text-pink-700">ゼラチン (Gelatin)</strong>, or <strong className="text-pink-700">みりん (Mirin)</strong> to match your dietary constraints.
                        </p>
                      </div>
                    )}

                    {/* General tips based on supermarket choices */}
                    <div className="p-3.5 rounded-xl bg-white border border-pink-100 shadow-2xs">
                      <p className="font-bold text-pink-800 mb-0.5">🛍️ Evening Discounts (Waribiki):</p>
                      <p className="text-[11px] leading-normal text-slate-600">
                        In major stores (AEON, Life, MaxValu), workers apply <strong className="text-pink-700">割引き (Discount)</strong> tags after 7 PM. Look for the famous yellow <strong className="text-pink-700">半額 (Hangaku - 50% Off)</strong> labels on sushi and bento.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white border border-pink-100 shadow-2xs">
                      <p className="font-bold text-pink-800 mb-0.5">🔋 Smart Expense tracking:</p>
                      <p className="text-[11px] leading-normal text-slate-600">
                        Convert receipts immediately after purchase using JPY2IDR to easily log expenses in your budgeting worksheets in Rupiah.
                      </p>
                    </div>

                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

      </main>

      {/* Elegant minimalist footer */}
      <footer className="bg-white border-t border-pink-100 py-8 mt-20 text-center">
        <div className="max-w-7xl mx-auto px-4 text-slate-400 text-xs space-y-2">
          <p className="font-semibold text-slate-500">
            JPY2IDR - Crafted exclusively for Indonesian Expats, Workers & Students living in Japan.
          </p>
          <p>
            Powered by high-precision Gemini 3.5 Flash Multimodal OCR & Translation.
          </p>
          <div className="flex justify-center space-x-4 pt-1.5 text-[11px] font-bold text-pink-500">
            <span>🇯🇵 Tokyo, Japan</span>
            <span>•</span>
            <span>🇮🇩 Jakarta, Indonesia</span>
            <span>•</span>
            <span>Wise Rate: Rp {exchangeRate} / ¥1</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
