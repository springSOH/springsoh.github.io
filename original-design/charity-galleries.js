(() => {
  "use strict";

  // Archived photos/posters are illustrative until confirmed outreach galleries are published.
  const DEFAULT_GALLERIES = [
    {id:"feeding-families",title:"Feeding Families",date:"",place:"",description:"Photographs from confirmed feeding outreaches will be added here.",cover:"assets/event-matuga-2026.webp",published:true,order:1,photos:[{src:"assets/event-matuga-2026.webp",caption:"Archived choir event poster (illustrative preview)"},{src:"assets/about.webp",caption:"Spring of Hope Choir group photograph"}]},
    {id:"supporting-children",title:"Supporting Children",date:"",place:"",description:"Photographs from confirmed child-support activities will be added here.",cover:"assets/event-kireka-2026.webp",published:true,order:2,photos:[{src:"assets/event-kireka-2026.webp",caption:"Archived choir event poster (illustrative preview)"},{src:"assets/choir.jpg",caption:"Spring of Hope Choir group photograph"}]},
    {id:"community-outreach",title:"Community Outreach",date:"",place:"",description:"Photographs and details from confirmed community outreach will be added here.",cover:"assets/about.webp",published:true,order:3,photos:[{src:"assets/about.webp",caption:"Choir group photograph (illustrative preview)"},{src:"assets/choir.jpg",caption:"Choir group photograph"}]},
    {id:"care-and-compassion",title:"Care & Compassion",date:"",place:"",description:"Photographs from confirmed care and compassion activities will be added here.",cover:"assets/choir.jpg",published:true,order:4,photos:[{src:"assets/choir.jpg",caption:"Choir group photograph (illustrative preview)"},{src:"assets/logo.webp",caption:"Spring of Hope Choir logo"}]}
  ];

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        })[character]
    );

  let galleries = [];
  let currentGallery = null;
  let currentPhotoIndex = 0;

  async function loadGalleries() {
    return DEFAULT_GALLERIES;
  }

  function formatEventLine(gallery) {
    const parts = [];

    if (gallery.date) {
      parts.push(gallery.date);
    }

    if (gallery.place) {
      parts.push(gallery.place);
    }

    return parts.length
      ? parts.join(" · ")
      : "Activity details to be added";
  }

  function installStyles() {
    if (
      document.getElementById(
        "sohCharityGalleryStyles"
      )
    ) {
      return;
    }

    const style = document.createElement(
      "style"
    );

    style.id =
      "sohCharityGalleryStyles";

    style.textContent = `
      body.soh-charity-gallery-open {
        overflow: hidden !important;
      }

      .soh-charity-gallery-wrap {
        width: 100%;
      }

      .soh-charity-gallery-grid {
        display: grid;
        grid-template-columns:
          repeat(4, minmax(0,1fr));
        gap: 12px;
        margin-top: 12px;
      }

      .soh-charity-gallery-card {
        overflow: hidden;
        border: 1px solid #dfe8e3;
        border-radius: 12px;
        background: #fff;
        cursor: pointer !important;
        position: relative;
        transition:
          transform .2s ease,
          box-shadow .2s ease;
        user-select: none;
        pointer-events: auto !important;
      }

      .soh-charity-gallery-card * {
        pointer-events: none;
      }

      .soh-charity-gallery-card:hover {
        transform: translateY(-3px);
        box-shadow:
          0 12px 28px rgba(3,52,40,.10);
      }

      .soh-charity-gallery-card:focus {
        outline: 3px solid #f2b423;
        outline-offset: 2px;
      }

      .soh-charity-gallery-cover {
        position: relative;
        height: 150px;
        overflow: hidden;
        background: #e9efec;
      }

      .soh-charity-gallery-cover img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform .25s ease;
      }

      .soh-charity-gallery-card:hover
      .soh-charity-gallery-cover img {
        transform: scale(1.035);
      }

      .soh-charity-photo-count {
        position: absolute;
        right: 9px;
        bottom: 9px;
        padding: 5px 9px;
        border-radius: 999px;
        background: rgba(0,0,0,.72);
        color: #fff;
        font-size: 11px;
        font-weight: 800;
      }

      .soh-charity-gallery-body {
        padding: 12px 11px 14px;
      }

      .soh-charity-gallery-body h3 {
        margin: 0 0 4px;
        color: #033428;
        font-size: 17px;
      }

      .soh-charity-gallery-event {
        display: block;
        margin-bottom: 7px;
        color: #987000;
        font-size: 11px;
        font-weight: 900;
      }

      .soh-charity-gallery-body p {
        margin: 0;
        color: #64766f;
        font-size: 12px;
        line-height: 1.5;
      }

      .soh-charity-gallery-link {
        display: inline-block;
        margin-top: 10px;
        color: #064b39;
        font-size: 12px;
        font-weight: 900;
      }

      .soh-charity-gallery-modal {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(2,23,18,.84);
        backdrop-filter: blur(8px);
      }

      .soh-charity-gallery-modal.show {
        display: flex !important;
      }

      .soh-charity-gallery-window {
        width: min(1050px,96vw);
        max-height: 90vh;
        overflow: auto;
        background: #f7faf7;
        border-radius: 18px;
        box-shadow:
          0 25px 90px rgba(0,0,0,.30);
      }

      .soh-charity-gallery-head {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 18px;
        padding: 18px 20px;
        background: rgba(255,255,255,.98);
        border-bottom: 1px solid #dfe8e3;
      }

      .soh-charity-gallery-head h3 {
        margin: 0 0 3px;
        color: #033428;
        font-size: 23px;
      }

      .soh-charity-gallery-head .event-line {
        display: block;
        color: #9a7000;
        font-size: 12px;
        font-weight: 900;
        margin-bottom: 6px;
      }

      .soh-charity-gallery-head p {
        margin: 0;
        max-width: 680px;
        color: #64766f;
        line-height: 1.5;
        font-size: 13px;
      }

      .soh-charity-close {
        flex: 0 0 auto;
        width: 40px;
        height: 40px;
        border: 0;
        border-radius: 50%;
        background: #edf3ef;
        color: #033428;
        font-size: 23px;
        cursor: pointer;
      }

      .soh-charity-photo-grid {
        display: grid;
        grid-template-columns:
          repeat(auto-fill,minmax(200px,1fr));
        gap: 10px;
        padding: 18px;
      }

      .soh-charity-photo {
        height: 190px;
        overflow: hidden;
        padding: 0;
        border: 0;
        border-radius: 11px;
        background: #e8efeb;
        cursor: zoom-in;
      }

      .soh-charity-photo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .soh-charity-lightbox {
        position: fixed;
        inset: 0;
        z-index: 1000001;
        display: none;
        flex-direction: column;
        background: rgba(0,0,0,.96);
        color: #fff;
      }

      .soh-charity-lightbox.show {
        display: flex !important;
      }

      .soh-charity-lightbox-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
      }

      .soh-charity-lightbox-title small {
        display: block;
        color: #c8d2ce;
      }

      .soh-charity-lightbox-close {
        width: 42px;
        height: 42px;
        border: 0;
        border-radius: 50%;
        background: rgba(255,255,255,.14);
        color: #fff;
        cursor: pointer;
        font-size: 25px;
      }

      .soh-charity-lightbox-stage {
        position: relative;
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        touch-action: pan-y;
      }

      .soh-charity-lightbox-img-wrap {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 75px;
        box-sizing: border-box;
      }

      .soh-charity-lightbox-img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        user-select: none;
      }

      .soh-charity-nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 50px;
        height: 50px;
        border: 0;
        border-radius: 50%;
        background: rgba(255,255,255,.15);
        color: #fff;
        cursor: pointer;
        font-size: 32px;
      }

      .soh-charity-prev {
        left: 15px;
      }

      .soh-charity-next {
        right: 15px;
      }

      .soh-charity-lightbox-bottom {
        padding: 10px 15px 15px;
        text-align: center;
      }

      .soh-charity-caption {
        margin-bottom: 5px;
        font-size: 14px;
      }

      .soh-charity-counter {
        color: #c8d2ce;
        font-size: 12px;
      }

      @media(max-width:950px) {
        .soh-charity-gallery-grid {
          grid-template-columns:
            repeat(2,minmax(0,1fr));
        }
      }

      @media(max-width:600px) {
        .soh-charity-gallery-grid {
          grid-template-columns: 1fr;
        }

        .soh-charity-gallery-cover {
          height: 210px;
        }

        .soh-charity-photo-grid {
          grid-template-columns:
            repeat(2,minmax(0,1fr));
          padding: 10px;
          gap: 7px;
        }

        .soh-charity-photo {
          height: 145px;
        }

        .soh-charity-lightbox-img-wrap {
          padding: 8px 10px;
        }

        .soh-charity-nav {
          top: auto;
          bottom: 62px;
          width: 44px;
          height: 44px;
        }

        .soh-charity-prev {
          left: 18px;
        }

        .soh-charity-next {
          right: 18px;
        }
      }
    `;

    document.head.appendChild(
      style
    );
  }

  function findCharitySection() {
    const headings = [
      ...document.querySelectorAll(
        "h1,h2,h3"
      )
    ];

    const heading = headings.find(
      (element) =>
        /our charity in action/i.test(
          element.textContent || ""
        )
    );

    if (!heading) {
      return null;
    }

    return (
      heading.closest("section") ||
      heading.parentElement
        ?.parentElement ||
      heading.parentElement
    );
  }

  function renderGalleries() {
    const section =
      findCharitySection();

    if (!section) {
      console.warn(
        "[Charity Galleries] Section not found."
      );
      return;
    }

    const visible = galleries
      .filter(
        (gallery) =>
          gallery.published !== false
      )
      .sort(
        (a, b) =>
          Number(a.order || 0) -
          Number(b.order || 0)
      );

    section.innerHTML = `
      <div class="soh-charity-gallery-wrap">

        <div class="soh83-charity-head">

          <div>
            <h2>
              Our Charity in Action
            </h2>

            <p>
              Explore our outreach galleries. Preview photographs are illustrative until confirmed activity photos are published.
            </p>
          </div>

        </div>

        <div
          class="soh-charity-gallery-grid"
          id="charityGalleryGrid"
        ></div>

      </div>
    `;

    const grid =
      document.getElementById(
        "charityGalleryGrid"
      );

    if (!grid) {
      return;
    }

    grid.innerHTML = visible
      .map(
        (gallery) => `
          <article
            class="soh-charity-gallery-card"
            data-gallery-id="${esc(
              gallery.id
            )}"
            tabindex="0"
            role="button"
            aria-label="Open ${esc(
              gallery.title
            )} gallery"
          >

            <div
              class="soh-charity-gallery-cover"
            >

              <img
                src="${esc(
                  gallery.cover ||
                  gallery.photos?.[0]?.src ||
                  "assets/logo.png"
                )}"
                alt="${esc(
                  gallery.title
                )}"
              />

              <span
                class="soh-charity-photo-count"
              >
                ▣
                ${gallery.photos?.length || 0}
                ${
                  gallery.photos?.length === 1
                    ? "photo"
                    : "photos"
                }
              </span>

            </div>

            <div
              class="soh-charity-gallery-body"
            >

              <h3>
                ${esc(gallery.title)}
              </h3>

              <span
                class="soh-charity-gallery-event"
              >
                ${esc(
                  formatEventLine(
                    gallery
                  )
                )}
              </span>

              <p>
                ${esc(
                  gallery.description || ""
                )}
              </p>

              <span
                class="soh-charity-gallery-link"
              >
                View Gallery →
              </span>

            </div>

          </article>
        `
      )
      .join("");
  }

  function installModal() {
    if (
      document.getElementById(
        "sohCharityGalleryModal"
      )
    ) {
      return;
    }

    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div
          class="soh-charity-gallery-modal"
          id="sohCharityGalleryModal"
        >

          <div
            class="soh-charity-gallery-window"
          >

            <div
              class="soh-charity-gallery-head"
            >

              <div>

                <h3
                  id="sohCharityGalleryTitle"
                >
                  Gallery
                </h3>

                <span
                  class="event-line"
                  id="sohCharityGalleryEvent"
                ></span>

                <p
                  id="sohCharityGalleryDescription"
                ></p>

              </div>

              <button
                type="button"
                class="soh-charity-close"
                id="sohCharityGalleryClose"
              >
                ×
              </button>

            </div>

            <div
              class="soh-charity-photo-grid"
              id="sohCharityGalleryPhotos"
            ></div>

          </div>

        </div>


        <div
          class="soh-charity-lightbox"
          id="sohCharityLightbox"
        >

          <div
            class="soh-charity-lightbox-top"
          >

            <div
              class="soh-charity-lightbox-title"
            >

              <strong
                id="sohCharityLightboxTitle"
              ></strong>

              <small>
                Use arrows or swipe
              </small>

            </div>

            <button
              type="button"
              class="soh-charity-lightbox-close"
              id="sohCharityLightboxClose"
            >
              ×
            </button>

          </div>

          <div
            class="soh-charity-lightbox-stage"
            id="sohCharityLightboxStage"
          >

            <button
              type="button"
              class="
                soh-charity-nav
                soh-charity-prev
              "
              id="sohCharityPrev"
            >
              ‹
            </button>

            <div
              class="soh-charity-lightbox-img-wrap"
            >

              <img
                class="soh-charity-lightbox-img"
                id="sohCharityLightboxImage"
                alt=""
              />

            </div>

            <button
              type="button"
              class="
                soh-charity-nav
                soh-charity-next
              "
              id="sohCharityNext"
            >
              ›
            </button>

          </div>

          <div
            class="soh-charity-lightbox-bottom"
          >

            <div
              class="soh-charity-caption"
              id="sohCharityCaption"
            ></div>

            <div
              class="soh-charity-counter"
              id="sohCharityCounter"
            ></div>

          </div>

        </div>
      `
    );
  }

  /*
   * EXPLICIT GLOBAL OPEN FUNCTION
   */
  function openGalleryById(id) {
    const gallery =
      galleries.find(
        (item) =>
          String(item.id) ===
          String(id)
      );

    if (!gallery) {
      console.warn(
        "[Charity Galleries] Gallery not found:",
        id
      );
      return;
    }

    currentGallery = gallery;

    document.getElementById(
      "sohCharityGalleryTitle"
    ).textContent =
      gallery.title;

    document.getElementById(
      "sohCharityGalleryEvent"
    ).textContent =
      formatEventLine(
        gallery
      );

    document.getElementById(
      "sohCharityGalleryDescription"
    ).textContent =
      gallery.description || "";

    const photos =
      document.getElementById(
        "sohCharityGalleryPhotos"
      );

    photos.innerHTML = (
      gallery.photos || []
    )
      .map(
        (photo, index) => `
          <button
            type="button"
            class="soh-charity-photo"
            data-photo-index="${index}"
          >
            <img
              src="${esc(photo.src)}"
              alt="${esc(
                photo.caption ||
                gallery.title
              )}"
              loading="lazy"
            />
          </button>
        `
      )
      .join("");

    document
      .getElementById(
        "sohCharityGalleryModal"
      )
      .classList.add(
        "show"
      );

    document.body.classList.add(
      "soh-charity-gallery-open"
    );
  }

  /*
   * EVENT DELEGATION
   *
   * This works even if another script later
   * rewrites the gallery cards.
   */
  function installDelegatedClicks() {
    document.addEventListener(
      "click",
      (event) => {
        const card =
          event.target.closest(
            ".soh-charity-gallery-card"
          );

        if (card) {
          event.preventDefault();

          openGalleryById(
            card.dataset.galleryId
          );

          return;
        }

        const photo =
          event.target.closest(
            ".soh-charity-photo"
          );

        if (photo) {
          event.preventDefault();

          openLightbox(
            Number(
              photo.dataset.photoIndex
            )
          );
        }
      },
      true
    );

    document.addEventListener(
      "keydown",
      (event) => {
        const focused =
          document.activeElement;

        if (
          focused?.classList?.contains(
            "soh-charity-gallery-card"
          ) &&
          (
            event.key === "Enter" ||
            event.key === " "
          )
        ) {
          event.preventDefault();

          openGalleryById(
            focused.dataset.galleryId
          );

          return;
        }

        const lightboxOpen =
          document
            .getElementById(
              "sohCharityLightbox"
            )
            ?.classList.contains(
              "show"
            );

        if (lightboxOpen) {
          if (
            event.key === "ArrowRight"
          ) {
            nextPhoto();
          }

          if (
            event.key === "ArrowLeft"
          ) {
            previousPhoto();
          }

          if (
            event.key === "Escape"
          ) {
            closeLightbox();
          }

          return;
        }

        if (
          event.key === "Escape"
        ) {
          closeGallery();
        }
      }
    );
  }

  function closeGallery() {
    document
      .getElementById(
        "sohCharityGalleryModal"
      )
      ?.classList.remove(
        "show"
      );

    document.body.classList.remove(
      "soh-charity-gallery-open"
    );
  }

  function openLightbox(index) {
    if (
      !currentGallery ||
      !currentGallery.photos?.length
    ) {
      return;
    }

    currentPhotoIndex =
      Math.max(
        0,
        Math.min(
          index,
          currentGallery.photos.length -
            1
        )
      );

    updateLightbox();

    document
      .getElementById(
        "sohCharityLightbox"
      )
      ?.classList.add(
        "show"
      );
  }

  function updateLightbox() {
    if (!currentGallery) {
      return;
    }

    const photo =
      currentGallery.photos[
        currentPhotoIndex
      ];

    if (!photo) {
      return;
    }

    const image =
      document.getElementById(
        "sohCharityLightboxImage"
      );

    image.src = photo.src;

    image.alt =
      photo.caption ||
      currentGallery.title;

    document.getElementById(
      "sohCharityLightboxTitle"
    ).textContent =
      currentGallery.title;

    document.getElementById(
      "sohCharityCaption"
    ).textContent =
      photo.caption || "";

    document.getElementById(
      "sohCharityCounter"
    ).textContent =
      `${
        currentPhotoIndex + 1
      } of ${
        currentGallery.photos.length
      }`;
  }

  function nextPhoto() {
    if (!currentGallery) {
      return;
    }

    currentPhotoIndex =
      (
        currentPhotoIndex + 1
      ) %
      currentGallery.photos.length;

    updateLightbox();
  }

  function previousPhoto() {
    if (!currentGallery) {
      return;
    }

    currentPhotoIndex =
      (
        currentPhotoIndex -
        1 +
        currentGallery.photos.length
      ) %
      currentGallery.photos.length;

    updateLightbox();
  }

  function closeLightbox() {
    document
      .getElementById(
        "sohCharityLightbox"
      )
      ?.classList.remove(
        "show"
      );
  }

  function installButtons() {
    document
      .getElementById(
        "sohCharityGalleryClose"
      )
      ?.addEventListener(
        "click",
        (event) => {
          event.stopPropagation();
          closeGallery();
        }
      );

    document
      .getElementById(
        "sohCharityLightboxClose"
      )
      ?.addEventListener(
        "click",
        (event) => {
          event.stopPropagation();
          closeLightbox();
        }
      );

    document
      .getElementById(
        "sohCharityNext"
      )
      ?.addEventListener(
        "click",
        (event) => {
          event.stopPropagation();
          nextPhoto();
        }
      );

    document
      .getElementById(
        "sohCharityPrev"
      )
      ?.addEventListener(
        "click",
        (event) => {
          event.stopPropagation();
          previousPhoto();
        }
      );

    document
      .getElementById(
        "sohCharityGalleryModal"
      )
      ?.addEventListener(
        "click",
        (event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            closeGallery();
          }
        }
      );

    let startX = 0;
    let startY = 0;

    const stage =
      document.getElementById(
        "sohCharityLightboxStage"
      );

    stage?.addEventListener(
      "touchstart",
      (event) => {
        const touch =
          event.touches[0];

        startX = touch.clientX;
        startY = touch.clientY;
      },
      {
        passive: true
      }
    );

    stage?.addEventListener(
      "touchend",
      (event) => {
        const touch =
          event.changedTouches[0];

        const dx =
          touch.clientX -
          startX;

        const dy =
          touch.clientY -
          startY;

        if (
          Math.abs(dx) < 45 ||
          Math.abs(dx) <
            Math.abs(dy)
        ) {
          return;
        }

        if (dx < 0) {
          nextPhoto();
        } else {
          previousPhoto();
        }
      },
      {
        passive: true
      }
    );
  }

  window.SOHCharityGalleries = {
    open: openGalleryById,

    async refresh() {
      galleries =
        await loadGalleries();

      renderGalleries();
    },

    getGalleries() {
      return JSON.parse(
        JSON.stringify(
          galleries
        )
      );
    }
  };

  async function init() {
    installStyles();

    installModal();

    galleries =
      await loadGalleries();

    renderGalleries();

    installDelegatedClicks();

    installButtons();

    console.log(
      "[SOH Charity Galleries] Ready:",
      galleries
    );
  }

  if (
    document.readyState === "loading"
  ) {
    document.addEventListener(
      "DOMContentLoaded",
      init,
      {
        once: true
      }
    );
  } else {
    init();
  }
})();