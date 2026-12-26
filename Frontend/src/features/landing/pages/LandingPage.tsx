import { useRef } from "react";
import {
  AccordionShowcase,
  Aurora,
  Button,
  CardRail,
  Container,
  DockNav,
  FaqList,
  FeatureItem,
  FloatingDevice,
  Haze,
  Icons,
  Marquee,
  PhoneFrame,
  RailCard,
  RailControls,
  Reveal,
  ScrollManager,
  ScrollProgress,
  ScrollStory,
  Section,
  SectionHeader,
  SmartLink,
  StackCards,
  Stat,
  TextReveal,
  WindowFrame,
  DeviceStage,
  useCardRail,
  usePageMeta,
  type ShowcaseItem,
  type StoryStep,
} from "@/components/lg";
import { useTheme } from "../../../hooks/useTheme";
import {
  AuditRailVisual,
  AuditWindowScreen,
  BookingRailVisual,
  EquipmentRailVisual,
  HeroPhoneScreen,
  LabRailVisual,
  OrgRailVisual,
  QrRailVisual,
  RolesWindowScreen,
  StoryApproveScreen,
  StoryQrScreen,
  StorySetupScreen,
  TrackingWindowScreen,
  TransferRailVisual,
} from "../components/ProductVisuals";
import { faqs, marqueeItems, roleCards, site, stats } from "../data/site";

function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2 text-h4 text-ink">
      <Icons.Beaker size={20} className="text-accent-strong" />
      <span>{site.brand}</span>
    </span>
  );
}

function BrandMark() {
  return <Icons.Beaker size={20} className="text-accent-strong" />;
}

export default function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const rail = useCardRail();
  const { isDark, toggleTheme } = useTheme();

  usePageMeta({
    title: "HikariLab — Quản lý phòng thí nghiệm và thiết bị",
    description:
      "Nền tảng quản lý tổ chức, phòng thí nghiệm, thiết bị theo mã QR, lịch mượn trả, điều chuyển liên phòng và nhật ký kiểm toán.",
  });

  const storySteps: StoryStep[] = [
    {
      id: "step-setup",
      title: "Khởi tạo tổ chức và phòng thí nghiệm.",
      body: "Thiết lập tổ chức Public hoặc Private, tạo các phòng thí nghiệm trực thuộc và phân công Laboratory Manager phụ trách từng khu vực.",
      summary: "Tạo tổ chức, mở phòng thí nghiệm và phân công người phụ trách.",
      backdrop: "cool",
      device: (
        <PhoneFrame statusBar>
          <StorySetupScreen />
        </PhoneFrame>
      ),
    },
    {
      id: "step-track",
      title: "Quản lý thiết bị và gắn mã QR định danh.",
      body: "Theo dõi từng máy móc riêng lẻ với mã QR tra cứu nhanh hoặc kiểm soát tồn kho theo số lượng khả dụng tại mỗi phòng lab.",
      summary: "Theo dõi đơn lẻ bằng mã QR hoặc theo lô số lượng khả dụng.",
      backdrop: "lilac",
      device: (
        <PhoneFrame statusBar>
          <StoryQrScreen />
        </PhoneFrame>
      ),
    },
    {
      id: "step-borrow",
      title: "Xét duyệt mượn trả và nhắc hạn tự động.",
      body: "Kiểm tra trùng lịch trước khi duyệt, ghi nhận bàn giao và hoàn trả thực tế, đồng thời cảnh báo ngay khi có yêu cầu quá hạn.",
      summary: "Kiểm tra lịch trống, duyệt yêu cầu, bàn giao và theo dõi quá hạn.",
      backdrop: "mint",
      device: (
        <PhoneFrame statusBar>
          <StoryApproveScreen />
        </PhoneFrame>
      ),
    },
  ];

  const showcaseItems: ShowcaseItem[] = [
    {
      id: "showcase-roles",
      title: "Phân quyền bốn vai trò rõ ràng.",
      body: "Tách bạch quyền hạn từ Owner, Organization Manager đến Laboratory Manager và Member để dữ liệu phòng nào nằm đúng phạm vi quản lý của phòng đó.",
      bullets: [
        "Tổ chức Public chờ duyệt hoặc Private qua mã mời",
        "Gán nhiều Laboratory Manager theo từng phòng thí nghiệm",
        "Kiểm soát truy cập API và tính năng theo vai trò",
      ],
      media: (
        <DeviceStage fit="contain" size="panel" backdrop="cool" rounded>
          <WindowFrame url="app.hikarilab.vn">
            <RolesWindowScreen />
          </WindowFrame>
        </DeviceStage>
      ),
    },
    {
      id: "showcase-tracking",
      title: "Hai chế độ theo dõi thiết bị song song.",
      body: "Quản lý thiết bị chuyên sâu với Individual Tracking cho máy móc đắt tiền và Quantity Tracking cho vật tư, dụng cụ sử dụng theo số lượng.",
      bullets: [
        "Sinh mã QR riêng cho từng thiết bị theo dõi đơn lẻ",
        "Cập nhật số lượng khả dụng theo thời gian thực khi mượn trả",
        "Tìm kiếm, lọc nhanh theo phòng thí nghiệm và trạng thái",
      ],
      media: (
        <DeviceStage fit="contain" size="panel" backdrop="warm" rounded>
          <WindowFrame url="app.hikarilab.vn">
            <TrackingWindowScreen />
          </WindowFrame>
        </DeviceStage>
      ),
    },
    {
      id: "showcase-audit",
      title: "Điều chuyển liên phòng và nhật ký kiểm toán.",
      body: "Mọi yêu cầu điều chuyển đều qua bước xác nhận của phòng nguồn và phòng đích. Mọi thay đổi trạng thái thiết bị được lưu lại để tra cứu bất cứ lúc nào.",
      bullets: [
        "Kiểm tra số lượng khả dụng trước khi tạo lệnh điều chuyển",
        "Xác nhận bàn giao và tiếp nhận thực tế giữa hai phòng",
        "Lưu vết người thực hiện, thời điểm và lịch sử biến động",
      ],
      media: (
        <DeviceStage fit="contain" size="panel" backdrop="subtle" rounded>
          <WindowFrame url="app.hikarilab.vn">
            <AuditWindowScreen />
          </WindowFrame>
        </DeviceStage>
      ),
    },
  ];

  return (
    <div className="lg-root flow-root">
      <DockNav
          logo={<BrandLogo />}
          mark={<BrandMark />}
          items={site.nav}
          cta={site.cta}
          ctaShort={site.ctaShort}
          secondary={site.secondary}
          homeHref={site.links.home}
        />

        <main>
          {/* 1. Hero */}
          <section ref={heroRef} className="lg-hero bg-canvas">
            <Aurora />
            <Container size="wide" className="lg-hero__inner relative z-raised flex-1">
              <div className="lg-hero__top pt-6 lg:pt-0">
                <h1 className="text-hero text-ink lg-hero-in">
                  <span className="block">Quản lý phòng lab.</span>
                  <span className="block text-ink-2">Rõ ràng từng thiết bị.</span>
                </h1>
              </div>

              <div className="lg-hero__device">
                <FloatingDevice scrollTarget={heroRef}>
                  <PhoneFrame className="lg-phone--float" statusBar glare>
                    <HeroPhoneScreen />
                  </PhoneFrame>
                </FloatingDevice>
              </div>

              <div className="lg-hero__bottom mt-10 flex max-w-measure flex-col gap-6 pb-8 lg:mt-0 lg:pb-0">
                <p className="text-lead text-ink-2">
                  Chuẩn hóa quy trình vận hành phòng thí nghiệm từ phân quyền tổ chức, theo dõi thiết bị bằng mã QR đến mượn trả và điều chuyển liên phòng.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild size="lg" variant="secondary">
                    <SmartLink href={site.links.signin}>Đăng nhập</SmartLink>
                  </Button>
                  <Button asChild size="lg">
                    <SmartLink href={site.links.signup}>Tạo tổ chức miễn phí</SmartLink>
                  </Button>
                </div>
                <p className="text-caption text-ink-2">
                  Hỗ trợ tổ chức Public và Private · Phân quyền 4 vai trò · Lưu vết lịch sử đầy đủ
                </p>
              </div>
            </Container>
          </section>

          {/* 2. Proof / Module Strip */}
          <Section tone="subtle" spacing="sm">
            <Container>
              <h2 className="sr-only">Chín phân hệ cốt lõi</h2>
              <p className="mb-6 text-label text-ink-2">
                Kiến trúc đồng bộ gồm chín phân hệ nghiệp vụ cho vận hành phòng thí nghiệm
              </p>
            </Container>
            <Marquee aria-label="Các phân hệ nghiệp vụ của HikariLab">
              {marqueeItems.map((item) => (
                <span key={item} className="inline-flex items-center gap-3 text-h4 text-ink-2">
                  <span className="size-1.5 rounded-pill bg-ink-3" aria-hidden="true" />
                  <span>{item}</span>
                </span>
              ))}
            </Marquee>
          </Section>

          {/* 3. Statement */}
          <Section tone="light">
            <Container size="text">
              <TextReveal
                as="h2"
                text="Một hệ thống thống nhất cho tổ chức, phòng thí nghiệm và từng thiết bị. Loại bỏ trùng lịch, thất lạc và sổ sách rời rạc."
              />
            </Container>
          </Section>

          {/* 4. CardRail (Required) */}
          <Section id="tinh-nang" tone="light" className="pt-0">
            <Container>
              <SectionHeader
                eyebrow="Phân hệ nghiệp vụ"
                title="Chín phân hệ cốt lõi."
                titleMuted="Kết nối liền mạch từ tổ chức đến từng thiết bị."
                actions={<RailControls rail={rail} label="phân hệ" />}
              />
            </Container>
            <CardRail rail={rail} label="Các phân hệ của HikariLab">
              <RailCard
                tone="sky"
                title="Tổ chức & Thành viên."
                body="Thiết lập mô hình Public hoặc Private, duyệt gia nhập và quản lý bốn vai trò."
                href={site.links.roles}
                media={<OrgRailVisual />}
              />
              <RailCard
                tone="mist"
                title="Phòng thí nghiệm."
                body="Cấu hình trạng thái hoạt động, người phụ trách và danh mục tài nguyên theo phòng."
                href={site.links.workflow}
                media={<LabRailVisual />}
              />
              <RailCard
                tone="sand"
                title="Theo dõi thiết bị."
                body="Hỗ trợ song song chế độ đơn lẻ và theo lô số lượng khả dụng trong kho."
                href={site.links.roles}
                media={<EquipmentRailVisual />}
              />
              <RailCard
                tone="slate"
                title="Định danh mã QR."
                body="Quét mã trực tiếp trên thiết bị để xem thông số, vị trí và lịch sử sử dụng."
                href={site.links.workflow}
                media={<QrRailVisual />}
              />
              <RailCard
                tone="ink"
                title="Đặt phòng & Mượn trả."
                body="Kiểm tra xung đột lịch theo khung giờ, duyệt phiếu, bàn giao và hoàn trả."
                href={site.links.workflow}
                media={<BookingRailVisual />}
              />
              <RailCard
                tone="clay"
                title="Điều chuyển liên phòng."
                body="Xác nhận hai chiều giữa phòng nguồn và phòng đích khi luân chuyển thiết bị."
                href={site.links.roles}
                media={<TransferRailVisual />}
              />
              <RailCard
                tone="mist"
                title="Kiểm toán & Thông báo."
                body="Tự động ghi nhận lịch sử thay đổi trạng thái và cảnh báo các phiếu quá hạn."
                href={site.links.faq}
                media={<AuditRailVisual />}
              />
            </CardRail>
          </Section>

          {/* 5. Showpiece 1: ScrollStory (Pinned #1) */}
          <Section id="quy-trinh" tone="subtle">
            <Container>
              <SectionHeader
                eyebrow="Quy trình vận hành"
                title="Ba bước rõ ràng."
                titleMuted="Từ khởi tạo phòng lab đến bàn giao thiết bị."
              />
              <ScrollStory steps={storySteps} numbered />
            </Container>
          </Section>

          {/* 6. Features Grid */}
          <Section tone="light">
            <Container>
              <SectionHeader
                eyebrow="Năng lực cốt lõi"
                title="Thiết kế cho thực tế phòng lab."
                titleMuted="Kiểm soát chặt chẽ mà vẫn nhanh gọn mỗi ngày."
              />
              <Reveal stagger className="grid grid-cols-1 gap-grid md:grid-cols-2 lg:grid-cols-3">
                <FeatureItem icon={<Icons.Building />} title="Đa tổ chức, đa phòng thí nghiệm">
                  Quản lý tập trung nhiều phòng lab trực thuộc cùng một tổ chức với chế độ truy cập Public hoặc Private linh hoạt.
                </FeatureItem>
                <FeatureItem icon={<Icons.ShieldCheck />} title="Phân quyền chặt chẽ theo phạm vi">
                  Kiểm tra quyền truy cập API và giao diện theo bốn vai trò Owner, Organization Manager, Laboratory Manager và Member.
                </FeatureItem>
                <FeatureItem icon={<Icons.QrCode />} title="Tra cứu thiết bị bằng mã QR">
                  Định danh từng thiết bị đơn lẻ bằng mã QR, xem ngay vị trí phòng hiện tại, trạng thái sẵn sàng và lịch sử bảo trì.
                </FeatureItem>
                <FeatureItem icon={<Icons.Calendar />} title="Kiểm tra trùng lịch tự động">
                  Đối chiếu khung giờ đăng ký sử dụng phòng và mượn thiết bị theo thời gian thực để ngăn xung đột trước khi xét duyệt.
                </FeatureItem>
                <FeatureItem icon={<Icons.Transfer />} title="Điều chuyển thiết bị có xác nhận">
                  Kiểm tra số lượng khả dụng tại phòng nguồn và yêu cầu xác nhận bàn giao, tiếp nhận đầy đủ giữa hai phòng thí nghiệm.
                </FeatureItem>
                <FeatureItem icon={<Icons.Clock />} title="Nhắc hạn và lưu vết kiểm toán">
                  Phát hiện sớm các phiếu chưa hoàn trả, gửi thông báo quá hạn kịp thời và lưu toàn bộ lịch sử thay đổi để đối soát.
                </FeatureItem>
              </Reveal>
            </Container>
          </Section>

          {/* 7. Showpiece 2: StackCards (Pinned #2) */}
          <Section tone="subtle">
            <Container>
              <SectionHeader
                eyebrow="Phân quyền vai trò"
                title="Một hệ thống cho mọi vai trò."
                titleMuted="Mỗi thành viên chỉ thấy đúng công việc cần xử lý."
              />
              <StackCards>
                {roleCards.map((role) => (
                  <article key={role.id} className="grid grid-cols-1 gap-grid bg-surface p-card lg:grid-cols-12 lg:items-start">
                    <div className="flex flex-col gap-4 lg:col-span-6">
                      <p className="text-label text-ink-2">{role.eyebrow}</p>
                      <h3 className="text-h2 text-ink">{role.title}</h3>
                      <p className="max-w-measure text-lead text-ink-2">{role.description}</p>
                    </div>
                    <ul className="flex flex-col gap-3 border-t border-hairline pt-6 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                      {role.responsibilities.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-body text-ink">
                          <Icons.Check size={20} className="mt-0.5 shrink-0 text-accent-strong" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </StackCards>
            </Container>
          </Section>

          {/* 8. AccordionShowcase */}
          <Section id="phan-quyen" tone="light">
            <Container>
              <SectionHeader
                eyebrow="Chi tiết hệ thống"
                title="Chuẩn hóa từng điểm chạm."
                titleMuted="Phân quyền, định danh và lưu vết trên cùng một giao diện."
              />
              <AccordionShowcase items={showcaseItems} />
            </Container>
          </Section>

          {/* 9. Dark Showcase + Numbers (Only dark section) */}
          <Section tone="dark" inset className="isolate">
            <Haze />
            <Container className="relative">
              <SectionHeader
                eyebrow="Kiến trúc toàn diện"
                title="Vận hành minh bạch bằng số liệu."
                titleMuted="Loại bỏ trùng lịch và thất lạc thiết bị."
              />
              <Reveal stagger className="grid grid-cols-1 gap-grid sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((item) => (
                  <Stat key={item.label} value={item.value} suffix={item.suffix} label={item.label} />
                ))}
              </Reveal>
            </Container>
          </Section>

          {/* 10. FAQ */}
          <Section id="cau-hoi" tone="subtle">
            <Container>
              <div className="grid grid-cols-1 gap-grid lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <SectionHeader
                    eyebrow="Giải đáp"
                    title="Câu hỏi thường gặp."
                    titleMuted="Những điều đội ngũ phòng lab cần biết trước khi bắt đầu."
                    flush
                  />
                </div>
                <div className="lg:col-span-8">
                  <FaqList items={faqs} />
                </div>
              </div>
            </Container>
          </Section>

          {/* 11. Final CTA */}
          <Section tone="light" spacing="lg">
            <Container size="text">
              <SectionHeader
                align="center"
                size="display"
                title="Sẵn sàng chuẩn hóa phòng thí nghiệm."
                titleMuted="Bắt đầu miễn phí chỉ trong vài phút."
                actions={
                  <>
                    <Button asChild size="lg" variant="secondary">
                      <SmartLink href={site.links.signin}>Đăng nhập</SmartLink>
                    </Button>
                    <Button asChild size="lg">
                      <SmartLink href={site.links.signup}>Tạo tài khoản ngay</SmartLink>
                    </Button>
                  </>
                }
              />
            </Container>
          </Section>
        </main>

        <footer className="border-t border-hairline bg-canvas py-section-sm">
          <Container>
            <div className="grid grid-cols-1 gap-grid lg:grid-cols-12 lg:items-center">
              <div className="flex flex-col gap-3 lg:col-span-5">
                <SmartLink href={site.links.home} className="w-fit rounded-chip">
                  <BrandLogo />
                </SmartLink>
                <p className="max-w-measure text-small text-ink-2">{site.tagline}</p>
              </div>
              <div className="flex flex-wrap items-center gap-6 lg:col-span-7 lg:justify-end">
                {site.nav.map((item) => (
                  <SmartLink
                    key={item.href}
                    href={item.href}
                    className="text-small text-ink-2 transition-opacity duration-fast hover:opacity-60"
                  >
                    {item.label}
                  </SmartLink>
                ))}
                <SmartLink
                  href={site.links.signin}
                  className="text-small text-ink-2 transition-opacity duration-fast hover:opacity-60"
                >
                  Đăng nhập
                </SmartLink>
                <SmartLink
                  href={site.links.signup}
                  className="text-small font-medium text-ink transition-opacity duration-fast hover:opacity-60"
                >
                  Đăng ký
                </SmartLink>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
                  className="lg-press grid size-10 place-items-center rounded-pill bg-surface-2 text-ink transition-opacity duration-fast hover:opacity-75"
                >
                  {isDark ? <Icons.Sun size={18} /> : <Icons.Moon size={18} />}
                </button>
              </div>
            </div>
            <div className="mt-10 border-t border-hairline pt-6 text-caption text-ink-2">
              <p>© 2026 {site.brand}. Hệ thống quản lý phòng thí nghiệm và thiết bị.</p>
            </div>
          </Container>
        </footer>
      <ScrollManager />
      <ScrollProgress />
    </div>
  );
}
