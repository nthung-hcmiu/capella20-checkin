/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // File nhap danh sach gui len may chu qua server action, mac dinh chi 1 MB
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
    // Font va file thiep cua designer de ve thiep dang file hinh: dua vao goi may chu cua route nay
    outputFileTracingIncludes: {
      "/api/thiep-anh/**": ["./src/assets/thiep/**/*"],
      // Bao cao PDF: font tieng Viet va du lieu font mac dinh cua thu vien ve PDF
      "/api/bao-cao": ["./src/assets/bao-cao/**/*", "./node_modules/@foliojs-fork/pdfkit/js/data/**/*"],
    },
    // Thu vien ve PDF doc file du lieu cua no luc chay, khong dong goi chung vao ma cua trang
    serverComponentsExternalPackages: ["pdfmake"],
  },
};

module.exports = nextConfig;
